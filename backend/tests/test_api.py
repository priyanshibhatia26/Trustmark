from __future__ import annotations

import base64

from fastapi.testclient import TestClient

from main import app
from tests.test_stego import textured_png

client = TestClient(app)


def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["ok"] is True


def test_embed_extract_roundtrip_via_api():
    cover = textured_png()
    embed = client.post(
        "/api/embed",
        files={"image": ("cover.png", cover, "image/png")},
        data={"message": "hello from API 🧪", "key": "demo-key"},
    )
    assert embed.status_code == 200, embed.text
    body = embed.json()
    stego = base64.b64decode(body["stego_png_base64"])
    extract = client.post(
        "/api/extract",
        files={"image": ("stego.png", stego, "image/png")},
        data={"key": "demo-key"},
    )
    assert extract.status_code == 200, extract.text
    assert extract.json()["message"] == "hello from API 🧪"

    wrong = client.post(
        "/api/extract",
        files={"image": ("stego.png", stego, "image/png")},
        data={"key": "other-key"},
    )
    assert wrong.status_code == 400
    assert "Could not recover" in wrong.json()["detail"]


def test_analyze_reports_capacity_and_quality():
    cover = textured_png()
    embed = client.post(
        "/api/embed",
        files={"image": ("cover.png", cover, "image/png")},
        data={"message": "metrics", "key": "k"},
    )
    stego = base64.b64decode(embed.json()["stego_png_base64"])
    analyze = client.post(
        "/api/analyze",
        files={
            "cover": ("cover.png", cover, "image/png"),
            "stego": ("stego.png", stego, "image/png"),
        },
        data={"key": "k"},
    )
    assert analyze.status_code == 200, analyze.text
    body = analyze.json()
    assert body["capacity_bits"] > 0
    assert body["payload_bytes"] == len("metrics".encode("utf-8"))
    assert body["mse"] >= 0
    assert body["extracted"] is True


def test_compare_endpoint():
    cover = textured_png(128, 128)
    embed = client.post(
        "/api/embed",
        files={"image": ("cover.png", cover, "image/png")},
        data={"message": "Compare test payload", "key": "comp-key"},
    )
    stego = base64.b64decode(embed.json()["stego_png_base64"])

    # Comparing cover with itself
    identical = client.post(
        "/api/compare",
        files={
            "cover": ("cover.png", cover, "image/png"),
            "stego": ("stego.png", cover, "image/png"),
        },
    )
    assert identical.status_code == 200, identical.text
    id_body = identical.json()
    assert id_body["mse"] == 0.0
    assert id_body["psnr_infinite"] is True
    assert id_body["psnr"] is None
    assert id_body["identical"] is True

    # Comparing cover with stego
    comp = client.post(
        "/api/compare",
        files={
            "cover": ("cover.png", cover, "image/png"),
            "stego": ("stego.png", stego, "image/png"),
        },
    )
    assert comp.status_code == 200, comp.text
    body = comp.json()
    assert body["mse"] > 0
    assert body["psnr"] is not None
    assert body["psnr"] > 25
    assert body["identical"] is False
    assert len(body["heatmap_base64"]) > 0


def test_steganalysis_endpoint():
    cover = textured_png(128, 128)
    res = client.post(
        "/api/steganalysis",
        files={"image": ("cover.png", cover, "image/png")},
    )
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["width"] == 128
    assert body["height"] == 128
    assert len(body["histogram"]) == 256
    assert "ones_ratio" in body["lsb_stats"]
    assert "mean_lattice_distance" in body["dct_stats"]
    assert len(body["notes"]) > 0
