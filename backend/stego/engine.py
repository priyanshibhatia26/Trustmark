from __future__ import annotations

import struct
from typing import Optional

import numpy as np

from stego.codec import (
    HEADER_OVERHEAD_BITS,
    MAGIC,
    bits_to_bytes,
    bytes_to_bits,
    frame_payload,
    parse_framed_payload,
)
from stego.dct import BLOCK, embed_bit_in_block, extract_bit_from_block
from stego.errors import StegoError
from stego.images import (
    decode_png_bytes,
    encode_png_bytes,
    luminance,
    replace_luminance,
    usable_grid,
)
from stego.metrics import channel_stats, mse, psnr
from stego.prng import permute_indices


def capacity_bits(image: np.ndarray) -> int:
    _, _, blocks = usable_grid(image.shape)
    return blocks


def payload_capacity_bytes(image: np.ndarray) -> int:
    bits = capacity_bits(image)
    if bits < HEADER_OVERHEAD_BITS:
        return 0
    return (bits - HEADER_OVERHEAD_BITS) // 8


def _blocks_from_y(y: np.ndarray) -> tuple[int, int, list[tuple[int, int]]]:
    rows, cols, _ = usable_grid(y.shape)
    coords = [(r, c) for r in range(rows) for c in range(cols)]
    return rows, cols, coords


def embed_message(cover_png: bytes, message: str, key: str) -> dict:
    if not key:
        raise StegoError("A shared secret key is required.")
    cover = decode_png_bytes(cover_png)
    framed = frame_payload(message)
    bits = bytes_to_bits(framed)
    available = capacity_bits(cover)
    if len(bits) > available:
        raise StegoError(
            f"Message is too large for this image. "
            f"Need {len(bits)} bits, capacity is {available} bits "
            f"({payload_capacity_bytes(cover)} message bytes after framing)."
        )

    y = luminance(cover)
    _, _, coords = _blocks_from_y(y)
    order = permute_indices(len(coords), key)
    stego_y = y.copy()
    for bit_index, bit in enumerate(bits):
        row, col = coords[order[bit_index]]
        block = stego_y[row * BLOCK : (row + 1) * BLOCK, col * BLOCK : (col + 1) * BLOCK]
        stego_y[row * BLOCK : (row + 1) * BLOCK, col * BLOCK : (col + 1) * BLOCK] = (
            embed_bit_in_block(block, bit)
        )

    stego = replace_luminance(cover, stego_y)
    stego_bytes = encode_png_bytes(stego)
    error = mse(cover, stego)
    return {
        "png_bytes": stego_bytes,
        "width": int(cover.shape[1]),
        "height": int(cover.shape[0]),
        "payload_bytes": len(message.encode("utf-8")),
        "payload_bits": len(bits),
        "capacity_bits": available,
        "capacity_bytes": payload_capacity_bytes(cover),
        "mse": error,
        "psnr": psnr(cover, stego),
        "cover_stats": channel_stats(cover),
        "stego_stats": channel_stats(stego),
    }


def extract_message(stego_png: bytes, key: str) -> dict:
    if not key:
        raise StegoError("A shared secret key is required.")
    stego = decode_png_bytes(stego_png)
    available = capacity_bits(stego)
    if available < HEADER_OVERHEAD_BITS:
        raise StegoError("Image is too small to contain a TrustMark payload.")

    y = luminance(stego)
    _, _, coords = _blocks_from_y(y)
    order = permute_indices(len(coords), key)

    header_bits = [
        extract_bit_from_block(
            y[
                coords[order[i]][0] * BLOCK : coords[order[i]][0] * BLOCK + BLOCK,
                coords[order[i]][1] * BLOCK : coords[order[i]][1] * BLOCK + BLOCK,
            ]
        )
        for i in range(HEADER_OVERHEAD_BITS)
    ]
    header = bits_to_bytes(header_bits)
    if header[:4] != MAGIC:
        raise StegoError(
            "Could not recover a valid payload. Use a TrustMark stego PNG and the same key."
        )
    length = struct.unpack(">I", header[4:8])[0]
    max_payload_bytes = (available - HEADER_OVERHEAD_BITS) // 8
    if length > max_payload_bytes:
        raise StegoError(
            "Could not recover a valid payload. Use a TrustMark stego PNG and the same key."
        )
    total_bits = HEADER_OVERHEAD_BITS + length * 8
    bits = header_bits + [
        extract_bit_from_block(
            y[
                coords[order[i]][0] * BLOCK : coords[order[i]][0] * BLOCK + BLOCK,
                coords[order[i]][1] * BLOCK : coords[order[i]][1] * BLOCK + BLOCK,
            ]
        )
        for i in range(HEADER_OVERHEAD_BITS, total_bits)
    ]
    framed = bits_to_bytes(bits)
    message = parse_framed_payload(framed, max_payload_bytes)
    return {
        "message": message,
        "payload_bytes": len(message.encode("utf-8")),
        "capacity_bits": available,
        "capacity_bytes": payload_capacity_bytes(stego),
        "width": int(stego.shape[1]),
        "height": int(stego.shape[0]),
        "stego_stats": channel_stats(stego),
    }


def analyze_images(
    cover_png: bytes,
    stego_png: Optional[bytes] = None,
    key: Optional[str] = None,
    message: Optional[str] = None,
) -> dict:
    cover = decode_png_bytes(cover_png)
    result: dict = {
        "capacity_bits": capacity_bits(cover),
        "capacity_bytes": payload_capacity_bytes(cover),
        "cover_stats": channel_stats(cover),
        "payload_bytes": None,
        "mse": None,
        "psnr": None,
        "stego_stats": None,
        "extracted": False,
    }
    if message is not None:
        result["payload_bytes"] = len(message.encode("utf-8"))
        needed = HEADER_OVERHEAD_BITS + result["payload_bytes"] * 8
        result["fits"] = needed <= result["capacity_bits"]
    if stego_png:
        stego = decode_png_bytes(stego_png)
        result["stego_stats"] = channel_stats(stego)
        result["mse"] = mse(cover, stego)
        result["psnr"] = psnr(cover, stego)
        if key:
            extracted = extract_message(stego_png, key)
            result["payload_bytes"] = extracted["payload_bytes"]
            result["extracted"] = True
    return result
