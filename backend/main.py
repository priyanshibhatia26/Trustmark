from __future__ import annotations

import base64
from typing import Optional

from fastapi import FastAPI, File, Form, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from stego.codec import HEADER_OVERHEAD_BITS
from stego.engine import analyze_images, capacity_bits, embed_message, extract_message, payload_capacity_bytes
from stego.errors import StegoError
from stego.images import decode_png_bytes
from stego.metrics import compare_images
from stego.steganalysis import (
    compute_dct_statistics,
    compute_lsb_statistics,
    compute_luminance_histogram,
)

app = FastAPI(
    title="TrustMark",
    description=(
        "Shared-key DCT image steganography demo. "
        "This is not encryption and does not claim undetectable hiding."
    ),
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _error(message: str, status: int = 400) -> JSONResponse:
    return JSONResponse(status_code=status, content={"detail": message})


async def _read_upload(upload: Optional[UploadFile], field: str) -> bytes:
    if upload is None:
        raise StegoError(f"{field} is required.")
    data = await upload.read()
    await upload.close()
    return data


@app.get("/api/health")
def health() -> dict:
    return {"ok": True, "service": "trustmark"}


@app.post("/api/embed")
async def embed(
    image: UploadFile = File(...),
    message: str = Form(...),
    key: str = Form(...),
):
    try:
        cover = await _read_upload(image, "Cover image")
        result = embed_message(cover, message, key)
    except StegoError as exc:
        return _error(str(exc))
    png_b64 = base64.b64encode(result["png_bytes"]).decode("ascii")
    return {
        "stego_png_base64": png_b64,
        "mime": "image/png",
        "width": result["width"],
        "height": result["height"],
        "payload_bytes": result["payload_bytes"],
        "payload_bits": result["payload_bits"],
        "capacity_bits": result["capacity_bits"],
        "capacity_bytes": result["capacity_bytes"],
        "mse": result["mse"],
        "psnr": None if result["psnr"] == float("inf") else result["psnr"],
        "psnr_infinite": result["psnr"] == float("inf"),
        "cover_stats": result["cover_stats"],
        "stego_stats": result["stego_stats"],
        "disclaimer": (
            "The payload is not encrypted. A shared key only selects DCT blocks. "
            "Recompression, editing, or a determined analyst can still damage or recover data."
        ),
    }


@app.post("/api/extract")
async def extract(
    image: UploadFile = File(...),
    key: str = Form(...),
):
    try:
        stego = await _read_upload(image, "Stego image")
        result = extract_message(stego, key)
    except StegoError as exc:
        return _error(str(exc))
    return result


@app.post("/api/analyze")
async def analyze(
    cover: UploadFile = File(...),
    stego: Optional[UploadFile] = File(None),
    key: Optional[str] = Form(None),
    message: Optional[str] = Form(None),
):
    try:
        cover_bytes = await _read_upload(cover, "Cover image")
        stego_bytes = None
        if stego is not None and stego.filename:
            stego_bytes = await _read_upload(stego, "Stego image")
            if not stego_bytes:
                stego_bytes = None
        result = analyze_images(
            cover_bytes,
            stego_png=stego_bytes,
            key=key or None,
            message=message if message is not None else None,
        )
    except StegoError as exc:
        return _error(str(exc))
    if result.get("psnr") == float("inf"):
        result["psnr"] = None
        result["psnr_infinite"] = True
    else:
        result["psnr_infinite"] = False
    return result


@app.get("/api/compare")
def compare_info() -> dict:
    return {"message": "POST cover and stego PNG files to /api/compare to compute MSE, PSNR, and difference heatmap."}


@app.post("/api/compare")
@app.post("/api/compare/")
@app.post("/api/quality")
@app.post("/api/quality/")
async def compare(
    cover: UploadFile = File(...),
    stego: UploadFile = File(...),
):
    try:
        cover_bytes = await _read_upload(cover, "Cover image")
        stego_bytes = await _read_upload(stego, "Stego image")
        cover_img = decode_png_bytes(cover_bytes)
        stego_img = decode_png_bytes(stego_bytes)
        res = compare_images(cover_img, stego_img)
    except StegoError as exc:
        return _error(str(exc))

    heatmap_b64 = ""
    if res.get("heatmap_png_bytes"):
        heatmap_b64 = base64.b64encode(res["heatmap_png_bytes"]).decode("ascii")

    return {
        "width": res["width"],
        "height": res["height"],
        "channels": res["channels"],
        "mse": res["mse"],
        "psnr": res["psnr"],
        "psnr_infinite": res["psnr_infinite"],
        "rmse": res["rmse"],
        "mae": res["mae"],
        "max_difference": res["max_difference"],
        "identical": res["identical"],
        "heatmap_base64": heatmap_b64,
        "cover_file_size": len(cover_bytes),
        "stego_file_size": len(stego_bytes),
        "cover_stats": res["cover_stats"],
        "stego_stats": res["stego_stats"],
    }


@app.get("/api/steganalysis")
def steganalysis_info() -> dict:
    return {"message": "POST a PNG image file to /api/steganalysis to compute luminance histogram, LSB, and DCT lattice metrics."}


@app.post("/api/steganalysis")
@app.post("/api/steganalysis/")
async def steganalysis(
    image: Optional[UploadFile] = File(None),
    cover: Optional[UploadFile] = File(None),
):
    try:
        upload = image if image is not None else cover
        if upload is None:
            raise StegoError("Analysis image is required (use form field 'image' or 'cover').")
        raw_bytes = await _read_upload(upload, "Analysis image")
        img = decode_png_bytes(raw_bytes)
        cap_bits = capacity_bits(img)
        cap_bytes = payload_capacity_bytes(img)
        hist = compute_luminance_histogram(img)
        lsb = compute_lsb_statistics(img)
        dct_stats = compute_dct_statistics(img)
        from stego.metrics import channel_stats
        c_stats = channel_stats(img)
    except StegoError as exc:
        return _error(str(exc))

    return {
        "width": int(img.shape[1]),
        "height": int(img.shape[0]),
        "channels": int(img.shape[2]) if img.ndim == 3 else 1,
        "file_size": len(raw_bytes),
        "capacity_bits": cap_bits,
        "capacity_bytes": cap_bytes,
        "header_overhead_bits": HEADER_OVERHEAD_BITS,
        "channel_stats": c_stats,
        "histogram": hist,
        "lsb_stats": lsb,
        "dct_stats": dct_stats,
        "notes": [
            "Luminance Histogram: Distribution of pixel intensities in the Y channel (0–255). Natural images typically exhibit smooth continuous curves.",
            "LSB Statistics: Compares bit-0 vs bit-1 proportions and conducts a Chi-Square Pairs-of-Values (PoVs) test. Uniform LSB replacement drives the ratio toward 50% and equalizes adjacent histogram pairs.",
            "DCT QIM Coefficient: Evaluates block AC coefficient (u=2, v=1) against quantization step α=28.0. Embedded blocks cluster around integer multiples of α, causing higher lattice alignment.",
            "Heuristic Limitation: High lattice alignment or balanced LSBs suggest potential modification, but cannot definitively prove intent without the secret key.",
        ],
    }
