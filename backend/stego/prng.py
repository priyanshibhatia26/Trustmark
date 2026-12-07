"""Deterministic HMAC-SHA256 keystream. Never uses Python's salted hash()."""

from __future__ import annotations

import hmac
import hashlib


def hmac_keystream(key: str, purpose: bytes, nbytes: int) -> bytes:
    if not key:
        raise ValueError("Secret key must not be empty.")
    key_bytes = key.encode("utf-8")
    out = bytearray()
    counter = 0
    while len(out) < nbytes:
        msg = purpose + b"\x00" + counter.to_bytes(8, "big")
        out.extend(hmac.new(key_bytes, msg, hashlib.sha256).digest())
        counter += 1
    return bytes(out[:nbytes])


def permute_indices(count: int, key: str, purpose: bytes = b"dct-block-order") -> list[int]:
    """Return a key-derived permutation of range(count) via HMAC argsort."""
    if count <= 0:
        return []
    stream = hmac_keystream(key, purpose, count * 8)
    ranks = [
        (int.from_bytes(stream[i * 8 : (i + 1) * 8], "big"), i) for i in range(count)
    ]
    ranks.sort()
    return [index for _, index in ranks]
