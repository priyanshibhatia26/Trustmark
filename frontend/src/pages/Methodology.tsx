import {
  BookOpen,
  Cpu,
  AlertTriangle,
} from "lucide-react";

export function MethodologyPage() {
  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <div className="page-header-badge">
          <BookOpen size={14} />
          <span>ACADEMIC FOUNDATIONS & SPECIFICATION</span>
        </div>
        <h1 className="page-title">Methodology & System Architecture</h1>
        <p className="page-description">
          Detailed technical documentation of the secret-key 8×8 block DCT image steganography algorithm,
          mathematical formulations, payload framing, and security limitations.
        </p>
      </div>

      {/* Security Disclaimer Banner */}
      <div className="alert-callout alert-warning">
        <div className="alert-icon">
          <AlertTriangle size={20} />
        </div>
        <div className="alert-body">
          <strong className="alert-title">Critical Security Boundary: No Message Encryption</strong>
          <p className="alert-text">
            TrustMark implements transform-domain steganography (covert data hiding), <strong>not</strong>{" "}
            cryptographic encryption. The shared secret key determines the pseudorandom spatial locations
            of the embedded bits via HMAC-SHA256, but does not cipher the UTF-8 payload. If an analyst
            locates the modulated DCT coefficients or tests potential keys, the underlying text is exposed.
          </p>
        </div>
      </div>

      {/* Section 1: Spatial vs Frequency Domain */}
      <div className="methodology-card">
        <div className="methodology-card-header">
          <div className="methodology-num">01</div>
          <div>
            <h2>Spatial vs Transform-Domain Steganography</h2>
            <span className="methodology-subtitle">Why 8×8 block DCT is preferred over spatial LSB</span>
          </div>
        </div>

        <p>
          Digital image steganography hides secret information within cover media such that the existence
          of the message is imperceptible. Traditional steganography often operates directly in the{" "}
          <strong>spatial domain</strong> via Least Significant Bit (LSB) replacement. While simple,
          spatial LSB suffers from significant vulnerabilities:
        </p>

        <div className="comparison-table-wrapper">
          <table className="methodology-table">
            <thead>
              <tr>
                <th>Feature</th>
                <th>Spatial Domain (LSB Replacement)</th>
                <th>Frequency Domain (TrustMark Block DCT)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Embedding Domain</strong></td>
                <td>Raw pixel intensity bits (0–255)</td>
                <td>Quantized frequency transform coefficients</td>
              </tr>
              <tr>
                <td><strong>Visual Distortion</strong></td>
                <td>Local noise in smooth areas</td>
                <td>Diffused across entire 8×8 pixel blocks</td>
              </tr>
              <tr>
                <td><strong>Robustness</strong></td>
                <td>Extremely fragile; destroyed by any filtering</td>
                <td>Resilient against minor noise and subtle level shifts</td>
              </tr>
              <tr>
                <td><strong>Steganalysis Resistance</strong></td>
                <td>Readily detected by Chi-Square & Sample Pairs</td>
                <td>Mid-frequency coefficients blend with natural texture energy</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 2: 2D Discrete Cosine Transform */}
      <div className="methodology-card">
        <div className="methodology-card-header">
          <div className="methodology-num">02</div>
          <div>
            <h2>2D Discrete Cosine Transform (DCT)</h2>
            <span className="methodology-subtitle">Decomposing spatial pixels into orthogonal frequency components</span>
          </div>
        </div>

        <p>
          The image is converted to the <strong>YCrCb</strong> color space to isolate the luminance (Y)
          channel from chrominance. Luminance is partitioned into non-overlapping 8×8 blocks. The 2D DCT
          converts each spatial block $f(x,y)$ into frequency coefficients $F(u,v)$:
        </p>

        <div className="math-box">
          <div className="math-title">Forward 2D DCT:</div>
          <pre>
{`F(u, v) = α(u) α(v) ∑_{x=0}^{7} ∑_{y=0}^{7} f(x, y) cos[ (2x + 1)uπ / 16 ] cos[ (2y + 1)vπ / 16 ]

where:
  α(0) = √(1/8),   α(u) = √(2/8)  for u ∈ {1, ..., 7}`}
          </pre>
        </div>

        <div className="math-box">
          <div className="math-title">Inverse 2D DCT (IDCT):</div>
          <pre>
{`f(x, y) = ∑_{u=0}^{7} ∑_{v=0}^{7} α(u) α(v) F(u, v) cos[ (2x + 1)uπ / 16 ] cos[ (2y + 1)vπ / 16 ]`}
          </pre>
        </div>

        <h3>Coefficient Selection Strategy: AC(2, 1)</h3>
        <p>
          An 8×8 DCT block contains 64 coefficients arranged from low frequency (top-left) to high frequency
          (bottom-right):
        </p>

        {/* 8x8 DCT Grid Visualizer */}
        <div className="dct-matrix-visualizer">
          <div className="dct-matrix-header">
            <span>8×8 DCT Frequency Matrix Layout:</span>
          </div>
          <div className="dct-grid">
            {Array.from({ length: 64 }).map((_, idx) => {
              const u = Math.floor(idx / 8);
              const v = idx % 8;
              const isDC = u === 0 && v === 0;
              const isTarget = u === 2 && v === 1;
              const isLow = u + v <= 2 && !isDC;
              const isHigh = u + v >= 8;

              return (
                <div
                  key={idx}
                  className={`dct-cell ${
                    isTarget
                      ? "target-cell"
                      : isDC
                      ? "dc-cell"
                      : isHigh
                      ? "high-cell"
                      : isLow
                      ? "low-cell"
                      : "mid-cell"
                  }`}
                  title={`(${u},${v}) - ${
                    isTarget
                      ? "TARGET EMBEDDING COEFFICIENT"
                      : isDC
                      ? "DC Coefficient (Preserved)"
                      : isHigh
                      ? "High Frequency (Fragile)"
                      : "Frequency Coefficient"
                  }`}
                >
                  <span className="coord">{u},{v}</span>
                  {isTarget && <span className="cell-tag">MOD</span>}
                  {isDC && <span className="cell-tag">DC</span>}
                </div>
              );
            })}
          </div>
          <div className="dct-grid-legend">
            <span className="legend-item"><span className="legend-swatch dc" /> DC (0,0): Average Block Brightness (Untouched)</span>
            <span className="legend-item"><span className="legend-swatch target" /> AC(2,1): Selected Mid-Frequency Target (α=28.0)</span>
            <span className="legend-item"><span className="legend-swatch mid" /> Mid-Frequency Band</span>
            <span className="legend-item"><span className="legend-swatch high" /> High-Frequency Band (Prone to zeroing)</span>
          </div>
        </div>
      </div>

      {/* Section 3: Deterministic PRNG Block Selection */}
      <div className="methodology-card">
        <div className="methodology-card-header">
          <div className="methodology-num">03</div>
          <div>
            <h2>Key-Derived Pseudorandom Permutation</h2>
            <span className="methodology-subtitle">HMAC-SHA256 keystream permutation across sessions</span>
          </div>
        </div>

        <p>
          Embedding sequentially from the top-left corner would create an obvious localized statistical
          anomaly. To scatter the payload uniformly across the carrier, TrustMark uses the shared key to
          permute the block order.
        </p>

        <div className="alert-callout alert-info">
          <div className="alert-icon">
            <Cpu size={16} />
          </div>
          <div className="alert-body">
            <strong className="alert-title">Avoiding Python's Nonce-Salted hash()</strong>
            <p className="alert-text">
              Python's built-in <code>hash()</code> function employs a randomized siphash salt that changes
              on every interpreter launch (for security against DoS attacks). Using <code>hash()</code> would
              prevent a receiver running in another process or machine from recovering the identical block order.
              TrustMark instead generates a deterministic keystream using <strong>HMAC-SHA256</strong>:
            </p>
          </div>
        </div>

        <div className="code-block-snippet">
          <pre>{`def hmac_keystream(key: str, purpose: bytes, nbytes: int) -> bytes:
    key_bytes = key.encode("utf-8")
    out = bytearray()
    counter = 0
    while len(out) < nbytes:
        msg = purpose + b"\\x00" + counter.to_bytes(8, "big")
        out.extend(hmac.new(key_bytes, msg, hashlib.sha256).digest())
        counter += 1
    return bytes(out[:nbytes])

def permute_indices(count: int, key: str) -> list[int]:
    stream = hmac_keystream(key, b"dct-block-order", count * 8)
    ranks = [(int.from_bytes(stream[i*8 : (i+1)*8], "big"), i) for i in range(count)]
    ranks.sort()
    return [index for _, index in ranks]`}</pre>
        </div>
      </div>

      {/* Section 4: Quantization Index Modulation (QIM) */}
      <div className="methodology-card">
        <div className="methodology-card-header">
          <div className="methodology-num">04</div>
          <div>
            <h2>Quantization Index Modulation (QIM)</h2>
            <span className="methodology-subtitle">Reversible coefficient quantization with quantization step α = 28.0</span>
          </div>
        </div>

        <p>
          To embed a bit b &isin; {'{0, 1}'} into coefficient C = F(2, 1), QIM quantizes C onto a uniform
          lattice of step size &alpha; = 28.0:
        </p>

        <div className="math-box">
          <div className="math-title">QIM Embedding Rule:</div>
          <pre>
{`q = round( C / α )

if q mod 2 == b:
    C_embedded = q × α
else:
    # Choose nearest parity point to minimize spatial error:
    up = (q + 1) × α
    down = (q - 1) × α
    q_adj = (q + 1) if |up - C| ≤ |down - C| else (q - 1)
    C_embedded = q_adj × α`}
          </pre>
        </div>

        <div className="math-box">
          <div className="math-title">QIM Extraction Rule:</div>
          <pre>
{`recovered_bit = round( C_stego / α ) mod 2`}
          </pre>
        </div>

        <p>
          Because converting from floating-point DCT back to 8-bit integers $[0, 255]$ introduces rounding
          error, TrustMark applies an iterative spatial correction loop (up to 16 iterations) using the
          exact DCT basis projection to guarantee that the integer spatial representation preserves the
          intended bit upon re-extraction.
        </p>
      </div>

      {/* Section 5: Framing & Capacity */}
      <div className="methodology-card">
        <div className="methodology-card-header">
          <div className="methodology-num">05</div>
          <div>
            <h2>Framing Header & Embedding Capacity</h2>
            <span className="methodology-subtitle">Structured payload format with integrity validation</span>
          </div>
        </div>

        <p>
          Raw bitstreams without framing cannot identify where messages end or verify if an extraction
          succeeded. TrustMark envelopes every payload inside a 12-byte header:
        </p>

        <div className="framing-diagram-box">
          <div className="frame-chunk magic">
            <span className="chunk-label">Magic Bytes</span>
            <strong>"TMK1"</strong>
            <span className="chunk-bytes">4 Bytes (32 bits)</span>
          </div>
          <div className="frame-chunk length">
            <span className="chunk-label">Payload Length</span>
            <strong>uint32 (Big-Endian)</strong>
            <span className="chunk-bytes">4 Bytes (32 bits)</span>
          </div>
          <div className="frame-chunk crc">
            <span className="chunk-label">CRC32 Checksum</span>
            <strong>IEEE 802.3 CRC</strong>
            <span className="chunk-bytes">4 Bytes (32 bits)</span>
          </div>
          <div className="frame-chunk payload">
            <span className="chunk-label">Secret Payload</span>
            <strong>UTF-8 String Bytes</strong>
            <span className="chunk-bytes">N Bytes (N × 8 bits)</span>
          </div>
        </div>

        <div className="math-box">
          <div className="math-title">Capacity Formulations:</div>
          <pre>
{`Total Blocks   = ⌊ Width / 8 ⌋ × ⌊ Height / 8 ⌋
Raw Bit Cap    = Total Blocks (1 bit per 8×8 block)
Header Bits    = 12 Bytes × 8 = 96 bits
Max Payload B  = ⌊ (Raw Bit Cap - 96) / 8 ⌋ Bytes`}
          </pre>
        </div>
      </div>

      {/* Section 6: Quality Metrics & Steganalysis */}
      <div className="methodology-card">
        <div className="methodology-card-header">
          <div className="methodology-num">06</div>
          <div>
            <h2>Fidelity Metrics & Steganalysis</h2>
            <span className="methodology-subtitle">MSE, PSNR, LSB Pairs-of-Values, and lattice distance</span>
          </div>
        </div>

        <div className="math-box">
          <div className="math-title">Mean Squared Error (MSE) & Peak Signal-to-Noise Ratio (PSNR):</div>
          <pre>
{`MSE = (1 / (M × N × C)) ∑_{x,y,c} [ Cover(x,y,c) - Stego(x,y,c) ]²

PSNR = 10 × log₁₀( 255² / MSE )   [in decibels (dB)]`}
          </pre>
        </div>

        <h3>Statistical Steganalysis Techniques</h3>
        <ul>
          <li>
            <strong>Pairs-of-Values (PoVs) Chi-Square Test:</strong> Natural images have unique frequencies
            for adjacent intensity bins $h(2k)$ and $h(2k+1)$. LSB embedding equalizes them toward their
            average. A low Chi-Square value across all pairs signals artificial equalization.
          </li>
          <li>
            <strong>Lattice Alignment Ratio:</strong> In natural images, DCT AC(2,1) coefficients are
            continuous. In a TrustMark stego image, blocks that hold payload bits have coefficients snapped
            to integer multiples of 28.0, reducing average distance to the lattice from $\approx 7.0$ to
            under $1.5$.
          </li>
        </ul>
      </div>
    </div>
  );
}
