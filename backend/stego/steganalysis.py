from __future__ import annotations

import cv2
import numpy as np

from stego.dct import BLOCK, COEFF_U, COEFF_V, ALPHA
from stego.images import luminance, usable_grid
from stego.metrics import channel_stats, mse, psnr


def compute_luminance_histogram(image: np.ndarray) -> list[int]:
    y = luminance(image)
    hist = cv2.calcHist([y], [0], None, [256], [0, 256])
    return [int(val[0]) for val in hist]


def compute_lsb_statistics(image: np.ndarray) -> dict:
    y = luminance(image)
    lsb = y & 1
    total_pixels = int(y.size)
    ones = int(np.count_nonzero(lsb))
    zeros = total_pixels - ones
    ones_ratio = float(ones / total_pixels) if total_pixels > 0 else 0.5

    # Pairs of Values (PoVs) Chi-Square test
    hist = cv2.calcHist([y], [0], None, [256], [0, 256]).flatten()
    chi_sq = 0.0
    dof = 0
    for k in range(128):
        h2k = hist[2 * k]
        h2kp1 = hist[2 * k + 1]
        pair_sum = h2k + h2kp1
        if pair_sum > 0:
            expected = pair_sum / 2.0
            chi_sq += ((h2k - expected) ** 2) / expected + ((h2kp1 - expected) ** 2) / expected
            dof += 1
    dof = max(dof - 1, 1)

    return {
        "total_pixels": total_pixels,
        "ones_count": ones,
        "zeros_count": zeros,
        "ones_ratio": ones_ratio,
        "chi_square_stat": float(chi_sq),
        "degrees_of_freedom": int(dof),
    }


def compute_dct_statistics(image: np.ndarray) -> dict:
    y = luminance(image)
    rows, cols, total_blocks = usable_grid(y.shape)
    if total_blocks == 0:
        return {
            "total_blocks": 0,
            "mean_lattice_distance": 0.0,
            "lattice_alignment_pct": 0.0,
            "even_q_count": 0,
            "odd_q_count": 0,
            "coeff_min": 0.0,
            "coeff_max": 0.0,
            "coeff_mean": 0.0,
            "coeff_std": 0.0,
        }

    coeffs: list[float] = []
    distances: list[float] = []
    evens = 0
    odds = 0
    aligned = 0  # within 2.0 of lattice point

    for r in range(rows):
        for c in range(cols):
            block = y[r * BLOCK : (r + 1) * BLOCK, c * BLOCK : (c + 1) * BLOCK].astype(np.float32)
            dct_blk = cv2.dct(block)
            val = float(dct_blk[COEFF_U, COEFF_V])
            coeffs.append(val)
            q = int(round(val / ALPHA))
            dist = abs(val - q * ALPHA)
            distances.append(dist)
            if dist <= 2.5:
                aligned += 1
            if q % 2 == 0:
                evens += 1
            else:
                odds += 1

    coeffs_arr = np.array(coeffs, dtype=np.float64)
    dist_arr = np.array(distances, dtype=np.float64)

    return {
        "total_blocks": total_blocks,
        "mean_lattice_distance": float(np.mean(dist_arr)),
        "lattice_alignment_pct": float((aligned / total_blocks) * 100.0),
        "even_q_count": evens,
        "odd_q_count": odds,
        "coeff_min": float(np.min(coeffs_arr)),
        "coeff_max": float(np.max(coeffs_arr)),
        "coeff_mean": float(np.mean(coeffs_arr)),
        "coeff_std": float(np.std(coeffs_arr)),
    }


def generate_difference_heatmap(cover: np.ndarray, stego: np.ndarray) -> bytes:
    if cover.shape != stego.shape:
        raise ValueError("Image dimensions must match.")
    diff = cv2.absdiff(cover, stego)
    # Amplify differences so slight 8x8 block variations stand out visually
    gray_diff = cv2.cvtColor(diff, cv2.COLOR_BGR2GRAY)
    amplified = np.clip(gray_diff.astype(np.float32) * 15.0, 0, 255).astype(np.uint8)
    heatmap = cv2.applyColorMap(amplified, cv2.COLORMAP_JET)
    ok, buf = cv2.imencode(".png", heatmap)
    if not ok:
        raise RuntimeError("Failed to encode heatmap")
    return buf.tobytes()

