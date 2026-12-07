import { FormEvent, useEffect, useState } from "react";
import {
  Sparkles,
  AlertCircle,
  Info,
} from "lucide-react";
import {
  compareImages,
  pngBase64ToObjectUrl,
  type CompareResult,
} from "../api";
import { Dropzone } from "../components/Dropzone";
import { useTrustMark } from "../context/TrustMarkContext";

export function QualityPage() {
  const { setLatestCompare, lastGeneratedStegoFile } = useTrustMark();

  const [cover, setCover] = useState<File | null>(null);
  const [stego, setStego] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CompareResult | null>(null);

  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [stegoPreview, setStegoPreview] = useState<string | null>(null);
  const [heatmapPreview, setHeatmapPreview] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"side-by-side" | "heatmap">("side-by-side");

  useEffect(() => {
    if (!cover) {
      setCoverPreview(null);
      return;
    }
    const url = URL.createObjectURL(cover);
    setCoverPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [cover]);

  useEffect(() => {
    if (!stego) {
      setStegoPreview(null);
      return;
    }
    const url = URL.createObjectURL(stego);
    setStegoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [stego]);

  useEffect(() => {
    if (!result?.heatmap_base64) {
      setHeatmapPreview(null);
      return;
    }
    const url = pngBase64ToObjectUrl(result.heatmap_base64);
    setHeatmapPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [result]);

  const loadSampleCover = async () => {
    setError(null);
    try {
      const response = await fetch("/sample-cover.png");
      if (!response.ok) throw new Error("Could not load sample cover image");
      const blob = await response.blob();
      const file = new File([blob], "sample-cover.png", { type: "image/png" });
      setCover(file);
      setResult(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load sample image");
    }
  };

  const handleUseLastStego = () => {
    if (lastGeneratedStegoFile) {
      setStego(lastGeneratedStegoFile);
      setResult(null);
      setError(null);
    }
  };

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setResult(null);

    if (!cover) {
      setError("Please select the original Cover image.");
      return;
    }
    if (!stego) {
      setError("Please select the corresponding Stego image.");
      return;
    }

    setBusy(true);
    try {
      const res = await compareImages(cover, stego);
      setResult(res);
      setLatestCompare({
        ...res,
        coverFilename: cover.name,
        stegoFilename: stego.name,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Comparison failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">Image Quality & PSNR</h1>
        <p className="page-description">
          Compare the original cover image with the stego image. We calculate Mean Squared Error (MSE),
          Peak Signal-to-Noise Ratio (PSNR), and generate an amplified difference heatmap.
        </p>
      </div>

      <div className="two-col-layout">
        {/* Upload Form Column */}
        <div className="card">
          <div className="card-header">
            <h2>1. Select Images to Compare</h2>
            <span className="card-subtitle">Both images must have the exact same dimensions</span>
          </div>

          <form onSubmit={onSubmit}>
            <Dropzone
              id="quality-cover-upload"
              label="Original Cover Image"
              file={cover}
              onFileSelect={(f) => {
                setCover(f);
                setResult(null);
                setError(null);
              }}
              showSampleButton={true}
              sampleButtonLabel="Use Sample Cover"
              onLoadSample={loadSampleCover}
              disabled={busy}
            />

            <Dropzone
              id="quality-stego-upload"
              label="Stego Image (Modified)"
              file={stego}
              onFileSelect={(f) => {
                setStego(f);
                setResult(null);
                setError(null);
              }}
              showLastGeneratedButton={!!lastGeneratedStegoFile}
              onLoadLastGenerated={handleUseLastStego}
              disabled={busy}
            />

            {error && (
              <div className="simple-alert error">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <div className="form-actions-row">
              <button
                type="submit"
                className="btn-primary w-full"
                disabled={busy || !cover || !stego}
              >
                {busy ? (
                  <>
                    <span className="spinner" />
                    Calculating Pixel Differences…
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    Calculate Image Quality & PSNR
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Simple Explanation of Formulas */}
          <div className="simple-callout info mt-4">
            <Info size={16} className="flex-shrink-0" />
            <div>
              <strong>Quick Reference Formulas:</strong>
              <p className="text-xs mt-1">
                <strong>MSE:</strong> Average squared difference between pixels:{" "}
                <code>(1/N) × ∑ (Cover - Stego)²</code>
              </p>
              <p className="text-xs mt-1">
                <strong>PSNR:</strong> Expressed in decibels (dB):{" "}
                <code>10 × log₁₀ ( 255² / MSE )</code>
              </p>
            </div>
          </div>
        </div>

        {/* Results Column */}
        <div className="card">
          <div className="card-header">
            <h2>2. Quality Results & Visual Comparison</h2>
            <span className="card-subtitle">Quantitative metrics and difference map</span>
          </div>

          {result ? (
            <div className="result-block">
              {/* Primary Stats Grid */}
              <div className="simple-stats-grid">
                <div className="stat-card highlight">
                  <span className="stat-card-label">PSNR Quality</span>
                  <strong className="stat-card-val font-mono">
                    {result.psnr_infinite ? "∞ (Identical)" : `${result.psnr?.toFixed(2)} dB`}
                  </strong>
                  <span className="stat-card-desc">
                    {result.psnr_infinite
                      ? "Zero difference"
                      : (result.psnr ?? 0) >= 40
                      ? "Virtually invisible (>40 dB)"
                      : "Noticeable distortion (<40 dB)"}
                  </span>
                </div>

                <div className="stat-card">
                  <span className="stat-card-label">MSE (Pixel Error)</span>
                  <strong className="stat-card-val font-mono">{result.mse.toFixed(3)}</strong>
                  <span className="stat-card-desc">Lower is better (0 = identical)</span>
                </div>

                <div className="stat-card">
                  <span className="stat-card-label">RMSE</span>
                  <strong className="stat-card-val font-mono">{result.rmse.toFixed(3)}</strong>
                  <span className="stat-card-desc">Root Mean Square Error</span>
                </div>

                <div className="stat-card">
                  <span className="stat-card-label">Max Pixel Difference</span>
                  <strong className="stat-card-val font-mono">
                    {result.max_difference.toFixed(0)} / 255
                  </strong>
                  <span className="stat-card-desc">MAE: {result.mae.toFixed(3)}</span>
                </div>
              </div>

              {/* View Switcher Tabs */}
              <div className="view-toggle-bar">
                <button
                  type="button"
                  className={`view-tab-btn ${activeTab === "side-by-side" ? "active" : ""}`}
                  onClick={() => setActiveTab("side-by-side")}
                >
                  Side-by-Side Images
                </button>
                <button
                  type="button"
                  className={`view-tab-btn ${activeTab === "heatmap" ? "active" : ""}`}
                  onClick={() => setActiveTab("heatmap")}
                >
                  Amplified Difference Heatmap (20×)
                </button>
              </div>

              {/* Side-by-Side View */}
              {activeTab === "side-by-side" && coverPreview && stegoPreview && (
                <div className="side-by-side-grid">
                  <div className="comparison-box">
                    <span className="comparison-label">Original Cover ({result.width}×{result.height})</span>
                    <img src={coverPreview} alt="Cover" className="comparison-img" />
                    <span className="comparison-meta">
                      Mean: {result.cover_stats.mean.toFixed(1)} | Std: {result.cover_stats.std.toFixed(1)}
                    </span>
                  </div>
                  <div className="comparison-box">
                    <span className="comparison-label">Stego Image ({result.width}×{result.height})</span>
                    <img src={stegoPreview} alt="Stego" className="comparison-img" />
                    <span className="comparison-meta">
                      Mean: {result.stego_stats.mean.toFixed(1)} | Std: {result.stego_stats.std.toFixed(1)}
                    </span>
                  </div>
                </div>
              )}

              {/* Heatmap View */}
              {activeTab === "heatmap" && heatmapPreview && (
                <div className="heatmap-container">
                  <div className="heatmap-img-wrap">
                    <img src={heatmapPreview} alt="Difference Heatmap" className="heatmap-img" />
                  </div>
                  <div className="heatmap-legend">
                    <div className="heatmap-gradient" />
                    <div className="heatmap-labels">
                      <span>No Change (Blue)</span>
                      <span>Minor (Cyan)</span>
                      <span>Moderate (Yellow)</span>
                      <span>Modified Blocks (Red)</span>
                    </div>
                  </div>
                  <p className="text-xs text-muted mt-2">
                    <strong>What does this heatmap show?</strong> We subtract the stego image from the cover
                    image and amplify the differences by 20×. The glowing spots reveal the exact 8×8 blocks
                    where message bits were hidden. Blue regions are completely untouched.
                  </p>
                </div>
              )}

              {/* Simple Table Explanation */}
              <div className="simple-table-box mt-3">
                <table className="simple-table">
                  <thead>
                    <tr>
                      <th>PSNR Range</th>
                      <th>Visual Quality</th>
                      <th>What It Means</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><strong>&gt; 50 dB</strong></td>
                      <td>Excellent</td>
                      <td>Indistinguishable from original</td>
                    </tr>
                    <tr>
                      <td><strong>40 – 50 dB</strong></td>
                      <td>High Quality</td>
                      <td>Imperceptible to normal human vision (TrustMark target)</td>
                    </tr>
                    <tr>
                      <td><strong>30 – 40 dB</strong></td>
                      <td>Acceptable</td>
                      <td>Slight artifacts may appear in smooth areas</td>
                    </tr>
                    <tr>
                      <td><strong>&lt; 30 dB</strong></td>
                      <td>Degraded</td>
                      <td>Visible distortion present</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="simple-empty-card">
              <Sparkles size={32} className="text-muted" />
              <h3>No Comparison Calculated Yet</h3>
              <p>
                Select both the original cover image and its stego counterpart, then click "Calculate Image Quality & PSNR".
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
