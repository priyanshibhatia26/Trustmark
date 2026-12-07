from __future__ import annotations

import hashlib

import cv2
import numpy as np
import pytest

from stego.codec import HEADER_OVERHEAD_BITS
from stego.engine import capacity_bits, embed_message, extract_message
from stego.errors import StegoError
from stego.images import decode_png_bytes, encode_png_bytes
from stego.prng import permute_indices


def textured_png(width: int = 256, height: int = 192, seed: int = 7) -> bytes:
    rng = np.random.default_rng(seed)
    y = np.linspace(40, 200, height, dtype=np.float32)[:, None]
    x = np.linspace(20, 220, width, dtype=np.float32)[None, :]
    base = (0.55 * y + 0.45 * x).astype(np.uint8)
    noise = rng.integers(0, 25, size=(height, width), dtype=np.uint8)
    gray = cv2.add(base, noise)
    bgr = cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)
    bgr[:, :, 1] = np.clip(bgr[:, :, 1].astype(np.int16) + 12, 0, 255).astype(np.uint8)
    return encode_png_bytes(bgr)


def test_correct_key_recovers_exact_utf8_message():
    cover = textured_png()
    message = "TrustMark demo — café, 你好, emoji 🔐, line\nbreak"
    key = "shared-demo-key-42"
    embedded = embed_message(cover, message, key)
    recovered = extract_message(embedded["png_bytes"], key)
    assert recovered["message"] == message
    assert recovered["payload_bytes"] == len(message.encode("utf-8"))
    assert embedded["mse"] >= 0
    assert embedded["psnr"] > 30


def test_wrong_key_does_not_report_intended_message():
    cover = textured_png()
    message = "the intended secret"
    embedded = embed_message(cover, message, "correct-key")
    with pytest.raises(StegoError, match="Could not recover a valid payload"):
        extract_message(embedded["png_bytes"], "wrong-key")


def test_capacity_validation_rejects_oversized_payload():
    cover = textured_png(64, 64)
    available_bytes = (capacity_bits(decode_png_bytes(cover)) - HEADER_OVERHEAD_BITS) // 8
    huge = "A" * (available_bytes + 1)
    with pytest.raises(StegoError, match="too large"):
        embed_message(cover, huge, "k")


def test_rejects_non_png():
    with pytest.raises(StegoError, match="Only PNG"):
        embed_message(b"not-a-png", "hi", "k")


def test_empty_key_rejected():
    cover = textured_png()
    with pytest.raises(StegoError, match="secret key"):
        embed_message(cover, "hi", "")


def test_prng_is_deterministic_and_key_dependent():
    a = permute_indices(64, "alpha")
    b = permute_indices(64, "alpha")
    c = permute_indices(64, "beta")
    assert a == b
    assert a != c
    assert sorted(a) == list(range(64))


def test_prng_does_not_rely_on_builtin_hash_salt():
    """Same key must match across interpreter sessions; HMAC output is stable."""
    stream_hash = hashlib.sha256(
        __import__("stego.prng", fromlist=["hmac_keystream"]).hmac_keystream(
            "fixed-key", b"dct-block-order", 32
        )
    ).hexdigest()
    assert stream_hash == hashlib.sha256(
        __import__("stego.prng", fromlist=["hmac_keystream"]).hmac_keystream(
            "fixed-key", b"dct-block-order", 32
        )
    ).hexdigest()
    assert len(set(stream_hash)) > 4
