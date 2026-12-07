from __future__ import annotations

import cv2
import numpy as np

from stego.errors import StegoError

BLOCK = 8
# Mid-frequency coefficient: more robust than high frequencies, less visible than DC.
COEFF_U = 2
COEFF_V = 1
ALPHA = 28.0


def _alpha(u: int) -> float:
    return math_sqrt_1_or_2(u)


def math_sqrt_1_or_2(u: int) -> float:
    return (1.0 / 8.0) ** 0.5 if u == 0 else (2.0 / 8.0) ** 0.5


def dct_basis(u: int, v: int) -> np.ndarray:
    i = np.arange(BLOCK, dtype=np.float64)[:, None]
    j = np.arange(BLOCK, dtype=np.float64)[None, :]
    au = math_sqrt_1_or_2(u)
    av = math_sqrt_1_or_2(v)
    basis = (
        au
        * av
        * np.cos(np.pi * (2 * i + 1) * u / (2 * BLOCK))
        * np.cos(np.pi * (2 * j + 1) * v / (2 * BLOCK))
    )
    return basis.astype(np.float32)


BASIS = dct_basis(COEFF_U, COEFF_V)


def qim_embed_coeff(coeff: float, bit: int) -> float:
    quantized = int(round(coeff / ALPHA))
    if quantized % 2 != bit:
        up = (quantized + 1) * ALPHA
        down = (quantized - 1) * ALPHA
        quantized = quantized + 1 if abs(up - coeff) <= abs(down - coeff) else quantized - 1
    return float(quantized * ALPHA)


def qim_extract_bit(coeff: float) -> int:
    quantized = int(round(coeff / ALPHA))
    return quantized % 2


def embed_bit_in_block(block: np.ndarray, bit: int) -> np.ndarray:
    spatial = block.astype(np.float32)
    for _ in range(16):
        dct_block = cv2.dct(spatial)
        current = float(dct_block[COEFF_U, COEFF_V])
        target = qim_embed_coeff(current, bit)
        spatial = spatial + (target - current) * BASIS
        quantized = np.clip(np.round(spatial), 0, 255).astype(np.float32)
        recovered = qim_extract_bit(float(cv2.dct(quantized)[COEFF_U, COEFF_V]))
        if recovered == bit:
            return quantized.astype(np.uint8)
        spatial = quantized
    raise StegoError(
        "A block could not hold a bit after rounding. Try a larger, more detailed PNG."
    )


def extract_bit_from_block(block: np.ndarray) -> int:
    dct_block = cv2.dct(block.astype(np.float32))
    return qim_extract_bit(float(dct_block[COEFF_U, COEFF_V]))
