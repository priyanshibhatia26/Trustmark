from __future__ import annotations

import struct
import zlib

from stego.errors import StegoError

MAGIC = b"TMK1"
HEADER_BYTES = 12  # magic (4) + length (4) + crc32 (4)
HEADER_OVERHEAD_BITS = HEADER_BYTES * 8


def crc32(data: bytes) -> int:
    return zlib.crc32(data) & 0xFFFFFFFF


def frame_payload(message: str) -> bytes:
    payload = message.encode("utf-8")
    header = MAGIC + struct.pack(">I", len(payload)) + struct.pack(">I", crc32(payload))
    return header + payload


def bytes_to_bits(data: bytes) -> list[int]:
    bits: list[int] = []
    for byte in data:
        for shift in range(7, -1, -1):
            bits.append((byte >> shift) & 1)
    return bits


def bits_to_bytes(bits: list[int]) -> bytes:
    if len(bits) % 8 != 0:
        raise StegoError("Extracted bit length is not byte-aligned.")
    out = bytearray()
    for i in range(0, len(bits), 8):
        value = 0
        for bit in bits[i : i + 8]:
            value = (value << 1) | bit
        out.append(value)
    return bytes(out)


def parse_framed_payload(data: bytes, max_payload_bytes: int) -> str:
    if len(data) < HEADER_BYTES:
        raise StegoError(
            "Could not recover a valid payload. Use a TrustMark stego PNG and the same key."
        )
    magic = data[:4]
    length = struct.unpack(">I", data[4:8])[0]
    expected_crc = struct.unpack(">I", data[8:12])[0]
    if magic != MAGIC or length > max_payload_bytes:
        raise StegoError(
            "Could not recover a valid payload. Use a TrustMark stego PNG and the same key."
        )
    payload = data[12 : 12 + length]
    if len(payload) != length or crc32(payload) != expected_crc:
        raise StegoError(
            "Could not recover a valid payload. Use a TrustMark stego PNG and the same key."
        )
    try:
        return payload.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise StegoError(
            "Could not recover a valid payload. Use a TrustMark stego PNG and the same key."
        ) from exc
