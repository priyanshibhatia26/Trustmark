from __future__ import annotations

import math

import cv2
import numpy as np

from stego.errors import StegoError


def mse(cover: np.ndarray, stego: np.ndarray) -> float:
    if cover.shape != stego.shape:
        raise StegoError("Cover and stego images must have the same dimensions.")
    a = cover.astype(np.float64)
    b = stego.astype(np.float64)
    return float(np.mean((a - b) ** 2))


def psnr(cover: np.ndarray, stego: np.ndarray) -> float:
    error = mse(cover, stego)
    if error == 0.0:
        return float("inf")
    return float(10.0 * math.log10((255.0**2) / error))


def channel_stats(image: np.ndarray) -> dict:
    pixels = image.astype(np.float64)
    return {
        "width": int(image.shape[1]),
        "height": int(image.shape[0]),
        "channels": int(image.shape[2]) if image.ndim == 3 else 1,
        "mean": float(np.mean(pixels)),
        "std": float(np.std(pixels)),
        "min": float(np.min(pixels)),
        "max": float(np.max(pixels)),
    }


def compare_images(cover: np.ndarray, stego: np.ndarray) -> dict:
    if cover.shape != stego.shape:
        raise StegoError(
            f"Image dimensions do not match: "
            f"Cover is {cover.shape[1]}×{cover.shape[0]}, "
            f"Stego is {stego.shape[1]}×{stego.shape[0]}."
        )
    diff = np.abs(cover.astype(np.float64) - stego.astype(np.float64))
    error = mse(cover, stego)
    p_val = psnr(cover, stego)
    rmse_val = math.sqrt(error)
    mae_val = float(np.mean(diff))
    max_diff = float(np.max(diff))

    # Generate amplified visual difference map
    gray_diff = cv2.cvtColor(cv2.absdiff(cover, stego), cv2.COLOR_BGR2GRAY)
    amplified = np.clip(gray_diff.astype(np.float32) * 20.0, 0, 255).astype(np.uint8)
    heatmap = cv2.applyColorMap(amplified, cv2.COLORMAP_JET)
    ok, buf = cv2.imencode(".png", heatmap)
    heatmap_bytes = buf.tobytes() if ok else b""

    return {
        "width": int(cover.shape[1]),
        "height": int(cover.shape[0]),
        "channels": int(cover.shape[2]) if cover.ndim == 3 else 1,
        "mse": error,
        "psnr": None if p_val == float("inf") else p_val,
        "psnr_infinite": p_val == float("inf"),
        "rmse": rmse_val,
        "mae": mae_val,
        "max_difference": max_diff,
        "identical": bool(error == 0.0),
        "heatmap_png_bytes": heatmap_bytes,
        "cover_stats": channel_stats(cover),
        "stego_stats": channel_stats(stego),
    }
