# TrustMark — Cybersecurity & DCT Steganography Dashboard

Working prototype of **secret-key-based transform-domain DCT image steganography**, built as a college assignment on digital watermarking, cybersecurity, and steganalysis.

A sender embeds an unencrypted UTF-8 message into the luminance channel of a PNG using 8×8 block Discrete Cosine Transforms (DCT) and Quantization Index Modulation (QIM). A shared secret key pseudorandomly permutes the block locations via HMAC-SHA256. A receiver extracts the payload using the same shared key.

> **Academic & Security Disclaimer:** This is **not encryption**. The shared key controls the embedding locations, but does not mathematically cipher the message. TrustMark does not claim undetectable hiding or immunity against advanced steganalysts or lossy recompression (such as JPEG).

---

## Dashboard Tabs

The web interface is structured into six dedicated, functional dashboard views:

1. **Overview (`/overview`):**
   - High-level system provenance, architecture pipeline diagram (Cover &rarr; HMAC &rarr; DCT QIM &rarr; IDCT &rarr; Keyed Extraction).
   - Real-time summary cards populated by actual session operations (no synthetic statistics).
   - Security boundaries and limitations callouts.

2. **Stego & Embedding (`/embed`):**
   - Cover PNG drag-and-drop upload with live dimension and capacity calculation.
   - Secret UTF-8 message input with real-time byte count and utilization progress bar.
   - Shared secret key input with visibility toggle.
   - DCT QIM embedding with real stego PNG preview and download button.
   - Quick-action buttons to test the generated image directly in Receiver or Quality Comparison.

3. **Receiver & Extraction (`/extract`):**
   - Stego PNG upload with one-click "Use Last Stego" button.
   - Keyed recovery with CRC32 integrity verification and `TMK1` framing validation.
   - Graceful wrong-key rejection (fails closed rather than printing corrupt noise).
   - Copy-to-clipboard for recovered text.

4. **Steganalysis (`/steganalysis`):**
   - Grayscale luminance histogram visualization (256 linear bins) with interactive tooltips and mean/variance indicators.
   - Spatial Least Significant Bit (LSB) statistics and Pairs-of-Values (PoVs) Chi-Square test.
   - Transform-domain QIM lattice alignment evaluation on coefficient AC(2,1).
   - Honest methodological notes separating empirical metrics from heuristic risk ratings.

5. **PSNR & Image Quality (`/quality`):**
   - Side-by-side comparison between original Cover and Stego images.
   - Exact mathematical calculation of Mean Squared Error (MSE), Peak Signal-to-Noise Ratio (PSNR), and Root Mean Squared Error (RMSE).
   - Handles $MSE = 0$ by displaying $\infty\text{ dB}$ (identical images).
   - Amplified $20\times$ visual difference heatmap (JET colormap) showing modified 8×8 blocks.

6. **Methodology (`/methodology`):**
   - In-depth academic documentation of spatial vs frequency domain steganography.
   - 2D DCT and IDCT mathematical formulas.
   - Interactive 8×8 DCT matrix layout visualizer.
   - Explanation of deterministic HMAC-SHA256 keystream vs Python's non-deterministic `hash()`.
   - Reversible QIM modulation rules and frame format specification (`TMK1` + length + CRC32).

---

## Light & Dark Theme Support

- Persisted in browser `localStorage` (`trustmark-theme`).
- Supports **Light Mode**, **Dark Mode**, and **System Preference**.
- Toggle available in the header and sidebar.
- Pre-hydration script in `index.html` prevents theme flicker/flashing on page reload.
- High-contrast accessible palettes in both modes.

---

## Local Setup & Development

Requires **Python 3.12+** and **Node.js 20+**.

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv .venv

# On Windows:
.venv\Scripts\activate
# On macOS/Linux:
source .venv/bin/activate

pip install -r requirements-dev.txt

# Run unit tests:
pytest

# Start development server:
uvicorn main:app --reload --port 8000
```

Backend API documentation is available at [http://localhost:8000/docs](http://localhost:8000/docs).

### 2. Frontend (React 19 + TypeScript + Vite)

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite automatically proxies `/api` requests to the FastAPI backend running on port 8000.

---

## API Endpoints

All processing is performed in memory without persistent filesystem writes:

| Method | Endpoint | Description | Parameters |
|---|---|---|---|
| `GET` | `/api/health` | Service health check | None |
| `POST` | `/api/embed` | Embed payload into PNG | `image` (file), `message` (text), `key` (text) |
| `POST` | `/api/extract` | Extract payload from stego PNG | `image` (file), `key` (text) |
| `POST` | `/api/compare` | Compute MSE, PSNR & difference map | `cover` (file), `stego` (file) |
| `POST` | `/api/steganalysis` | Calculate histogram, LSB & DCT metrics | `image` (file) |
| `POST` | `/api/analyze` | Multi-image comparative analysis | `cover` (file), optional `stego`, `key`, `message` |

---

## Deployment on Vercel

The project is structured for deployment using Vercel **Services** (monorepo containing FastAPI and Vite):

1. Commit and push repository to GitHub/GitLab.
2. Import the repository in [Vercel](https://vercel.com).
3. `vercel.json` defines two services:
   - `frontend` service rooted at `frontend/` (Vite static build)
   - `backend` service rooted at `backend/` (`main:app` with Python 3.12 runtime)
   - Rewrites route `/api/(.*)` to the backend service and `/(.*)` to the frontend.
4. Images are processed entirely in memory via `base64` and byte streams to stay compliant with serverless execution limits.
