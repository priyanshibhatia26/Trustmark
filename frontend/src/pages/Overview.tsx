import { Link } from "react-router-dom";
import {
  Lock,
  Unlock,
  Sparkles,
  BarChart2,
  Info,
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  Cpu,
  Eye,
  FileText,
} from "lucide-react";
import { useTrustMark } from "../context/TrustMarkContext";

export function OverviewPage() {
  const { latestEmbed, latestExtract, latestCompare, latestSteganalysis } = useTrustMark();

  return (
    <div className="page-container">
      {/* Student Project Header */}
      <div className="page-header">
        <div className="project-badge">
          <FileText size={14} />
          <span>College Assignment • Steganography & Digital Watermarking</span>
        </div>
        <h1 className="page-title">TrustMark — Image Steganography Project</h1>
        <p className="page-description">
          A clean, working demonstration of secret-key image steganography. Hide secret messages
          inside image frequency coefficients using 8×8 block Discrete Cosine Transform (DCT) and
          Quantization Index Modulation (QIM).
        </p>
      </div>

      {/* Simple Concept Note */}
      <div className="simple-callout info">
        <strong>Project Overview & Security Note:</strong> This project focuses on <em>steganography</em>{" "}
        (hiding the existence of a message inside an image) rather than encryption. A shared secret key
        is used to select which 8×8 DCT blocks hold the message bits so they are scattered evenly across
        the image. The message itself is unencrypted UTF-8 text protected by a CRC32 integrity check.
      </div>

      {/* Quick Navigation Cards */}
      <div className="section-title-row">
        <h2>What would you like to do?</h2>
        <span className="section-subtitle">Select a tool from the navigation below</span>
      </div>

      <div className="quick-actions-grid">
        <Link to="/hide" className="quick-card">
          <div className="quick-card-icon-wrap embed">
            <Lock size={20} />
          </div>
          <div className="quick-card-content">
            <h3>Hide Message</h3>
            <p>Embed secret text into an image using a shared secret key.</p>
          </div>
          <ArrowRight size={16} className="quick-card-arrow" />
        </Link>

        <Link to="/extract" className="quick-card">
          <div className="quick-card-icon-wrap extract">
            <Unlock size={20} />
          </div>
          <div className="quick-card-content">
            <h3>Extract Message</h3>
            <p>Recover the secret text from a stego image using the same key.</p>
          </div>
          <ArrowRight size={16} className="quick-card-arrow" />
        </Link>

        <Link to="/quality" className="quick-card">
          <div className="quick-card-icon-wrap quality">
            <Sparkles size={20} />
          </div>
          <div className="quick-card-content">
            <h3>Image Quality</h3>
            <p>Compare original and stego images to check MSE and PSNR.</p>
          </div>
          <ArrowRight size={16} className="quick-card-arrow" />
        </Link>

        <Link to="/steganalysis" className="quick-card">
          <div className="quick-card-icon-wrap steg">
            <BarChart2 size={20} />
          </div>
          <div className="quick-card-content">
            <h3>Steganalysis</h3>
            <p>Inspect image histograms, LSB distributions, and DCT patterns.</p>
          </div>
          <ArrowRight size={16} className="quick-card-arrow" />
        </Link>

        <Link to="/about" className="quick-card">
          <div className="quick-card-icon-wrap about">
            <Info size={20} />
          </div>
          <div className="quick-card-content">
            <h3>About Project</h3>
            <p>Read an easy explanation of 8×8 DCT, QIM, and CRC32 framing.</p>
          </div>
          <ArrowRight size={16} className="quick-card-arrow" />
        </Link>
      </div>

      {/* Real Operations Summary (Actual session results) */}
      <div className="section-title-row">
        <h2>Recent Operations</h2>
        <span className="section-subtitle">
          Real results calculated during your current session (no fake data)
        </span>
      </div>

      {latestEmbed || latestExtract || latestCompare || latestSteganalysis ? (
        <div className="operations-summary-grid">
          {latestEmbed && (
            <div className="operation-card">
              <div className="operation-card-header">
                <div className="op-title-row">
                  <Lock size={16} className="text-accent" />
                  <strong>Latest Message Hidden</strong>
                </div>
                <span className="op-time">
                  <Clock size={12} /> {latestEmbed.timestamp}
                </span>
              </div>
              <div className="op-metrics-grid">
                <div className="op-metric">
                  <span className="op-metric-label">Dimensions</span>
                  <span className="op-metric-val">
                    {latestEmbed.width}×{latestEmbed.height} px
                  </span>
                </div>
                <div className="op-metric">
                  <span className="op-metric-label">Payload Size</span>
                  <span className="op-metric-val">{latestEmbed.payload_bytes} bytes</span>
                </div>
                <div className="op-metric">
                  <span className="op-metric-label">MSE (Pixel Error)</span>
                  <span className="op-metric-val">{latestEmbed.mse.toFixed(3)}</span>
                </div>
                <div className="op-metric">
                  <span className="op-metric-label">PSNR Quality</span>
                  <span className="op-metric-val font-mono">
                    {latestEmbed.psnr_infinite ? "∞ (Identical)" : `${latestEmbed.psnr?.toFixed(2)} dB`}
                  </span>
                </div>
              </div>
              <div className="op-card-footer">
                <span className="op-badge success">
                  <CheckCircle2 size={12} />
                  <span>
                    {((latestEmbed.payload_bits / latestEmbed.capacity_bits) * 100).toFixed(1)}% Capacity Used
                  </span>
                </span>
                <Link to="/hide" className="btn-link-action">
                  Open in Hide Message &rarr;
                </Link>
              </div>
            </div>
          )}

          {latestExtract && (
            <div className="operation-card">
              <div className="operation-card-header">
                <div className="op-title-row">
                  <Unlock size={16} className="text-cyan" />
                  <strong>Latest Message Extracted</strong>
                </div>
                <span className="op-time">
                  <Clock size={12} /> {latestExtract.timestamp}
                </span>
              </div>
              <div className="op-metrics-grid">
                <div className="op-metric">
                  <span className="op-metric-label">Extracted Size</span>
                  <span className="op-metric-val">{latestExtract.payload_bytes} bytes</span>
                </div>
                <div className="op-metric">
                  <span className="op-metric-label">Image Grid</span>
                  <span className="op-metric-val">
                    {latestExtract.width}×{latestExtract.height} px
                  </span>
                </div>
                <div className="op-metric">
                  <span className="op-metric-label">Capacity</span>
                  <span className="op-metric-val">{latestExtract.capacity_bytes} bytes</span>
                </div>
                <div className="op-metric">
                  <span className="op-metric-label">Integrity</span>
                  <span className="op-metric-val text-success">CRC32 Matched</span>
                </div>
              </div>
              <div className="op-recovered-preview">
                <span className="op-preview-label">Recovered Text Snippet:</span>
                <code>
                  {latestExtract.message.slice(0, 50)}
                  {latestExtract.message.length > 50 ? "…" : ""}
                </code>
              </div>
              <div className="op-card-footer">
                <span className="op-badge success">
                  <CheckCircle2 size={12} />
                  <span>Success</span>
                </span>
                <Link to="/extract" className="btn-link-action">
                  Open in Extract Message &rarr;
                </Link>
              </div>
            </div>
          )}

          {latestCompare && (
            <div className="operation-card">
              <div className="operation-card-header">
                <div className="op-title-row">
                  <Sparkles size={16} className="text-accent" />
                  <strong>Latest Quality Comparison</strong>
                </div>
                <span className="op-time">
                  <Clock size={12} /> {latestCompare.timestamp}
                </span>
              </div>
              <div className="op-metrics-grid">
                <div className="op-metric">
                  <span className="op-metric-label">MSE</span>
                  <span className="op-metric-val">{latestCompare.mse.toFixed(3)}</span>
                </div>
                <div className="op-metric">
                  <span className="op-metric-label">PSNR</span>
                  <span className="op-metric-val font-mono">
                    {latestCompare.psnr_infinite ? "∞ (Identical)" : `${latestCompare.psnr?.toFixed(2)} dB`}
                  </span>
                </div>
                <div className="op-metric">
                  <span className="op-metric-label">RMSE</span>
                  <span className="op-metric-val">{latestCompare.rmse.toFixed(3)}</span>
                </div>
                <div className="op-metric">
                  <span className="op-metric-label">Max Pixel Δ</span>
                  <span className="op-metric-val">{latestCompare.max_difference.toFixed(0)} / 255</span>
                </div>
              </div>
              <div className="op-card-footer">
                <span className="op-badge info">
                  <span>Quality Evaluated</span>
                </span>
                <Link to="/quality" className="btn-link-action">
                  View Difference Heatmap &rarr;
                </Link>
              </div>
            </div>
          )}

          {latestSteganalysis && (
            <div className="operation-card">
              <div className="operation-card-header">
                <div className="op-title-row">
                  <BarChart2 size={16} className="text-accent" />
                  <strong>Latest Steganalysis</strong>
                </div>
                <span className="op-time">
                  <Clock size={12} /> {latestSteganalysis.timestamp}
                </span>
              </div>
              <div className="op-metrics-grid">
                <div className="op-metric">
                  <span className="op-metric-label">LSB 1s Ratio</span>
                  <span className="op-metric-val">
                    {(latestSteganalysis.lsb_stats.ones_ratio * 100).toFixed(2)}%
                  </span>
                </div>
                <div className="op-metric">
                  <span className="op-metric-label">Lattice Alignment</span>
                  <span className="op-metric-val">
                    {latestSteganalysis.dct_stats.lattice_alignment_pct.toFixed(1)}%
                  </span>
                </div>
                <div className="op-metric">
                  <span className="op-metric-label">Mean Distance</span>
                  <span className="op-metric-val">
                    {latestSteganalysis.dct_stats.mean_lattice_distance.toFixed(2)}
                  </span>
                </div>
                <div className="op-metric">
                  <span className="op-metric-label">Total Blocks</span>
                  <span className="op-metric-val">
                    {latestSteganalysis.dct_stats.total_blocks.toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="op-card-footer">
                <span className="op-badge info">
                  <Eye size={12} />
                  <span>Histogram & Tests Ready</span>
                </span>
                <Link to="/steganalysis" className="btn-link-action">
                  View Full Report &rarr;
                </Link>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="simple-empty-card">
          <p>
            No operations have been run yet in this session. Start by hiding a secret message or
            inspecting an image!
          </p>
          <Link to="/hide" className="btn-primary">
            <Lock size={15} />
            Try Hiding a Message
          </Link>
        </div>
      )}

      {/* Simple 4-Step Diagram */}
      <div className="section-title-row">
        <h2>How TrustMark Works (Simple 4 Steps)</h2>
        <span className="section-subtitle">
          The basic pipeline from cover image to recovered secret message
        </span>
      </div>

      <div className="workflow-grid">
        <div className="workflow-step-card">
          <div className="step-number">Step 1</div>
          <div className="step-icon">
            <Layers size={18} />
          </div>
          <h4>Block Division</h4>
          <p>
            The image is split into small 8×8 pixel blocks. We only modify the brightness (luminance Y)
            channel so color tint is unaffected.
          </p>
        </div>

        <div className="workflow-step-card">
          <div className="step-number">Step 2</div>
          <div className="step-icon">
            <Cpu size={18} />
          </div>
          <h4>Key-Based Shuffling</h4>
          <p>
            The shared secret key uses HMAC-SHA256 to shuffle the 8×8 blocks. This spreads message bits
            randomly across the whole image.
          </p>
        </div>

        <div className="workflow-step-card">
          <div className="step-number">Step 3</div>
          <div className="step-icon">
            <Lock size={18} />
          </div>
          <h4>DCT & QIM Embedding</h4>
          <p>
            Each selected block is converted to frequencies via 2D DCT. We slightly adjust coefficient
            (2,1) using step size 28 to store 0s and 1s.
          </p>
        </div>

        <div className="workflow-step-card">
          <div className="step-number">Step 4</div>
          <div className="step-icon">
            <Unlock size={18} />
          </div>
          <h4>Extraction & Checksum</h4>
          <p>
            The receiver uses the same key to reconstruct the block order, reads the bit values, and
            verifies the CRC32 checksum.
          </p>
        </div>
      </div>

      {/* Why DCT & Limitations */}
      <div className="two-col-grid">
        <div className="card">
          <h3>Why use DCT instead of spatial LSB?</h3>
          <p className="card-text">
            Standard spatial LSB (Least Significant Bit) replaces raw pixel bits. It is very easy to
            detect with basic statistical tests and breaks under slight image adjustments.
          </p>
          <p className="card-text">
            Discrete Cosine Transform (DCT) converts blocks into frequency components. By embedding
            into mid-frequencies, the changes look like natural image texture to the human eye while
            providing much better resistance to noise than raw spatial bits.
          </p>
        </div>

        <div className="card">
          <h3>Project Limitations (College Assignment Scope)</h3>
          <ul className="simple-bullet-list">
            <li>
              <strong>Unencrypted text:</strong> The key decides <em>where</em> bits are stored, but
              the text is not encrypted. Anyone who extracts the bits can read the message.
            </li>
            <li>
              <strong>Requires lossless PNG:</strong> Saving as a lossy JPEG will quantize frequencies
              and erase the hidden bits.
            </li>
            <li>
              <strong>CRC32 is for integrity:</strong> It checks if the key was correct or if data was
              corrupted, but it is not a cryptographic signature.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
