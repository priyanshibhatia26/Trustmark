from __future__ import annotations

import cv2
import numpy as np

from stego.errors import StegoError

PNG_MAGIC = b"\x89PNG\r\n\x1a\n"
MAX_UPLOAD_BYTES = 8 * 1024 * 1024
MAX_SIDE = 2048
BLOCK = 8


def decode_png_bytes(data: bytes) -> np.ndarray:
    if not data:
        raise StegoError("No image data was provided.")
    if len(data) > MAX_UPLOAD_BYTES:
        raise StegoError("Image file is too large (maximum 8 MB).")
    if not data.startswith(PNG_MAGIC):
        raise StegoError("Only PNG images are supported.")
    array = np.frombuffer(data, dtype=np.uint8)
    image = cv2.imdecode(array, cv2.IMREAD_UNCHANGED)
    if image is None:
        raise StegoError("Could not decode the PNG image.")
    if image.dtype != np.uint8:
        max_val = float(np.iinfo(image.dtype).max) if np.issubdtype(image.dtype, np.integer) else 1.0
        image = np.clip(image.astype(np.float32) / max_val * 255.0, 0, 255).astype(np.uint8)
    if image.ndim == 2:
        bgr = cv2.cvtColor(image, cv2.COLOR_GRAY2BGR)
    elif image.ndim == 3 and image.shape[2] == 3:
        bgr = image
    elif image.ndim == 3 and image.shape[2] == 4:
        bgr = cv2.cvtColor(image, cv2.COLOR_BGRA2BGR)
    else:
        raise StegoError("Unsupported PNG channel layout.")
    height, width = bgr.shape[:2]
    if height < BLOCK * 8 or width < BLOCK * 8:
        raise StegoError("Image is too small. Use a PNG at least 64×64 pixels.")
    if height > MAX_SIDE or width > MAX_SIDE:
        raise StegoError(f"Image is too large. Maximum dimension is {MAX_SIDE}px.")
    return bgr


def encode_png_bytes(bgr: np.ndarray) -> bytes:
    ok, buffer = cv2.imencode(".png", bgr, [cv2.IMWRITE_PNG_COMPRESSION, 3])
    if not ok:
        raise StegoError("Failed to encode the stego PNG.")
    return buffer.tobytes()


def luminance(bgr: np.ndarray) -> np.ndarray:
    ycc = cv2.cvtColor(bgr, cv2.COLOR_BGR2YCrCb)
    return ycc[:, :, 0].copy()


def replace_luminance(bgr: np.ndarray, y: np.ndarray) -> np.ndarray:
    ycc = cv2.cvtColor(bgr, cv2.COLOR_BGR2YCrCb)
    ycc[:, :, 0] = y
    return cv2.cvtColor(ycc, cv2.COLOR_YCrCb2BGR)


def usable_grid(shape: tuple[int, ...]) -> tuple[int, int, int]:
    height, width = shape[:2]
    rows = height // BLOCK
    cols = width // BLOCK
    return rows, cols, rows * cols
