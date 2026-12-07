import { FormEvent, useState } from "react";
import {
  Activity,
  BarChart3,
  FileSearch,
  AlertTriangle,
  Info,
  Layers,
  Cpu,
} from "lucide-react";
import { runSteganalysis, type SteganalysisResult } from "../api";
import { Dropzone } from "../components/Dropzone";
import { HistogramChart } from "../components/HistogramChart";
import { useTrustMark } from "../context/TrustMarkContext";

export function SteganalysisPage() {
  const { setLatestSteganalysis, lastGeneratedStegoFile } = useTrustMark();

  const [image, setImage] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SteganalysisResult | null>(null);

  const loadSample = async () => {
    setError(null);
    try {
      const response = await fetch("/sample-cover.png");
      if (!response.ok) throw new Error("Could not load sample cover image");
      const blob = await response.blob();
      const file = new File([blob], "sample-cover.png", { type: "image/png" });
      setImage(file);
      setResult(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load sample image");
    }
  };

  const handleUseLastStego = () => {
    if (lastGeneratedStegoFile) {
      setImage(lastGeneratedStegoFile);
      setResult(null);
      setError(null);
    }
  };

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setResult(null);

    if (!image) {
      setError("Please choose or drag-and-drop a PNG image to analyze.");
      return;
    }

    setBusy(true);
    try {
      const res = await runSteganalysis(image);
      setResult(res);
      setLatestSteganalysis({
        ...res,
        filename: image.name,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Steganalysis failed.");
    } finally {
      setBusy(false);
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <div className="page-header-badge">
          <Activity size={14} />
          <span>STATISTICAL IMAGE INSPECTION</span>
        </div>
        <h1 className="page-title">Steganalysis & Forensic Profiling</h1>
        <p className="page-description">
          Analyze pixel distributions, LSB plane entropy, and DCT coefficient clustering for potential
          steganographic modifications.
        </p>
      </div>

      {/* Honest Scientific Caution Banner */}
      <div className="alert-callout alert-warning">
        <div className="alert-icon">
          <AlertTriangle size={20} />
        </div>
        <div className="alert-body">
          <strong className="alert-title">Academic & Heuristic Boundary</strong>
          <p className="alert-text">
            Basic statistical steganalysis is <strong>not</strong> an absolute binary detector. Statistical
            anomalies can occur in natural textures, synthetic computer graphics, or compressed imagery.
            Calculated metrics below are exact empirical values, while interpretive risk ratings are
            heuristic observations.
          </p>
        </div>
      </div>

      <div className="analysis-layout-grid">
        {/* Upload Form */}
        <div className="panel-card">
          <div className="panel-card-header">
            <h2>Image Selection</h2>
            <span className="panel-subtitle">Upload any PNG to inspect statistical features</span>
          </div>

          <form onSubmit={onSubmit}>
            <Dropzone
              id="steganalysis-upload"
              label="Select Image for Inspection"
              file={image}
              onFileSelect={(f) => {
                setImage(f);
                setResult(null);
                setError(null);
              }}
              showSampleButton={true}
              sampleButtonLabel="Inspect Sample Cover"
              onLoadSample={loadSample}
              showLastGeneratedButton={!!lastGeneratedStegoFile}
              onLoadLastGenerated={handleUseLastStego}
              disabled={busy}
            />

            {error && (
              <div className="form-alert-box error">
                <AlertTriangle size={16} />
                <span>{error}</span>
              </div>
            )}

            <div className="form-actions-row">
              <button
                type="submit"
                className="btn-primary btn-submit-full"
                disabled={busy || !image}
              >
                {busy ? (
                  <>
                    <span className="spinner" />
                    Extracting Frequencies & Computing Statistics…
                  </>
                ) : (
                  <>
                    <FileSearch size={16} />
                    Run Statistical Steganalysis
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Quick Guide */}
          <div className="steganalysis-guide-box">
            <h4>What Steganalysis Examines:</h4>
            <div className="guide-item">
              <BarChart3 size={16} className="guide-icon" />
              <div>
                <strong>Luminance Histogram</strong>
                <p>Detects unnatural spikes, comb effects, or flattened regions across 0–255 grayscale values.</p>
              </div>
            </div>
            <div className="guide-item">
              <Layers size={16} className="guide-icon" />
              <div>
                <strong>LSB Entropy & PoVs Chi-Square</strong>
                <p>Evaluates parity distribution and Pairs-of-Values equalization in the lowest spatial bit plane.</p>
              </div>
            </div>
            <div className="guide-item">
              <Cpu size={16} className="guide-icon" />
              <div>
                <strong>DCT QIM Coefficient Clustering</strong>
                <p>
                  Tests whether AC(2,1) coefficients cluster unnaturally around integer multiples of step α=28.0.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Results Panel */}
        <div className="panel-card">
          <div className="panel-card-header">
            <h2>Inspection Results</h2>
            <span className="panel-subtitle">Empirical measurements & algorithm-specific metrics</span>
          </div>

          {result ? (
            <div className="result-display-block">
              {/* File Info Metrics */}
              <div className="metrics-summary-grid">
                <div className="metric-cell">
                  <span className="metric-cell-label">Resolution</span>
                  <strong className="metric-cell-value">
                    {result.width}×{result.height} px
                  </strong>
                  <span className="metric-cell-sub">
                    {result.dct_stats.total_blocks.toLocaleString()} 8×8 blocks
                  </span>
                </div>

                <div className="metric-cell">
                  <span className="metric-cell-label">File Size</span>
                  <strong className="metric-cell-value">{formatFileSize(result.file_size)}</strong>
                  <span className="metric-cell-sub">{result.channels} color channels</span>
                </div>

                <div className="metric-cell">
                  <span className="metric-cell-label">Max Theoretical Capacity</span>
                  <strong className="metric-cell-value">{result.capacity_bytes} B</strong>
                  <span className="metric-cell-sub">{result.capacity_bits} raw bits</span>
                </div>

                <div className="metric-cell">
                  <span className="metric-cell-label">Luminance Mean & Std</span>
                  <strong className="metric-cell-value font-mono">
                    {result.channel_stats.mean.toFixed(1)} ± {result.channel_stats.std.toFixed(1)}
                  </strong>
                  <span className="metric-cell-sub">Range: {result.channel_stats.min}–{result.channel_stats.max}</span>
                </div>
              </div>

              {/* Luminance Histogram */}
              <div className="analysis-sub-card">
                <HistogramChart
                  data={result.histogram}
                  mean={result.channel_stats.mean}
                  std={result.channel_stats.std}
                />
              </div>

              {/* LSB Plane Statistics */}
              <div className="analysis-sub-card">
                <div className="sub-card-header">
                  <h3>Spatial Domain: Least Significant Bit (LSB) Statistics</h3>
                  <span className="sub-badge info">Calculated</span>
                </div>
                <div className="stats-two-col">
                  <div className="stat-row">
                    <span className="stat-label">Total Evaluated Pixels</span>
                    <strong className="stat-val font-mono">{result.lsb_stats.total_pixels.toLocaleString()}</strong>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">LSB Bit 1s Ratio</span>
                    <strong className="stat-val font-mono">
                      {(result.lsb_stats.ones_ratio * 100).toFixed(3)}% ({result.lsb_stats.ones_count.toLocaleString()} ones)
                    </strong>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">LSB Bit 0s Ratio</span>
                    <strong className="stat-val font-mono">
                      {((result.lsb_stats.zeros_count / result.lsb_stats.total_pixels) * 100).toFixed(3)}% ({result.lsb_stats.zeros_count.toLocaleString()} zeros)
                    </strong>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">PoVs Chi-Square Statistic</span>
                    <strong className="stat-val font-mono">
                      {result.lsb_stats.chi_square_stat.toFixed(2)} (df: {result.lsb_stats.degrees_of_freedom})
                    </strong>
                  </div>
                </div>
                <p className="analysis-explanation">
                  Natural images typically maintain natural variance between adjacent intensity pairs (2k, 2k+1).
                  Sequential LSB replacement equalizes pairs, driving the ratio close to exactly 50.00% and
                  dropping the Chi-Square value.
                </p>
              </div>

              {/* DCT QIM Coefficient Analysis */}
              <div className="analysis-sub-card">
                <div className="sub-card-header">
                  <h3>Frequency Domain: TrustMark DCT AC(2,1) QIM Statistics</h3>
                  <span className="sub-badge accent">Algorithm-Specific</span>
                </div>
                <div className="stats-two-col">
                  <div className="stat-row">
                    <span className="stat-label">Mean Distance to Lattice (α=28.0)</span>
                    <strong className="stat-val font-mono">
                      {result.dct_stats.mean_lattice_distance.toFixed(3)} / 14.0
                    </strong>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Lattice Alignment Ratio (≤2.5)</span>
                    <strong className="stat-val font-mono">
                      {result.dct_stats.lattice_alignment_pct.toFixed(2)}% of blocks
                    </strong>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">QIM Parity Ratio (Even / Odd)</span>
                    <strong className="stat-val font-mono">
                      {result.dct_stats.even_q_count} / {result.dct_stats.odd_q_count}
                    </strong>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Coeff AC(2,1) Range & Std</span>
                    <strong className="stat-val font-mono">
                      [{result.dct_stats.coeff_min.toFixed(0)}, {result.dct_stats.coeff_max.toFixed(0)}] (σ={result.dct_stats.coeff_std.toFixed(1)})
                    </strong>
                  </div>
                </div>

                {/* Interpretation based on real data */}
                <div className={`heuristic-callout ${result.dct_stats.lattice_alignment_pct > 30 ? "warn" : "normal"}`}>
                  <Info size={16} />
                  <span>
                    <strong>Observation:</strong>{" "}
                    {result.dct_stats.lattice_alignment_pct > 30
                      ? `High lattice alignment (${result.dct_stats.lattice_alignment_pct.toFixed(1)}%) detected on coefficient AC(2,1). This is characteristic of TrustMark QIM steganography modulation.`
                      : `Lattice alignment (${result.dct_stats.lattice_alignment_pct.toFixed(1)}%) is within standard continuous texture variance (unmodulated or low utilization).`}
                  </span>
                </div>
              </div>

              {/* Forensic Notes */}
              <div className="forensic-notes-card">
                <h4>Methodological Notes</h4>
                <ul>
                  {result.notes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="empty-preview-card">
              <div className="empty-preview-icon">
                <Activity size={36} />
              </div>
              <h3>No Analysis Run Yet</h3>
              <p>
                Upload an image or load the sample cover to inspect luminance histograms, LSB entropy,
                and transform-domain DCT QIM coefficient alignment.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
