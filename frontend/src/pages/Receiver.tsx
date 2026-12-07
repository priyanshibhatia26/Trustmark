import { FormEvent, useState } from "react";
import {
  Unlock,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  Info,
} from "lucide-react";
import { extractMessage, type ExtractResult } from "../api";
import { Dropzone } from "../components/Dropzone";
import { useTrustMark } from "../context/TrustMarkContext";

export function ReceiverPage() {
  const { setLatestExtract, lastGeneratedStegoFile } = useTrustMark();

  const [image, setImage] = useState<File | null>(null);
  const [key, setKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExtractResult | null>(null);
  const [copied, setCopied] = useState(false);

  const handleUseLastStego = () => {
    if (lastGeneratedStegoFile) {
      setImage(lastGeneratedStegoFile);
      setResult(null);
      setError(null);
    }
  };

  const handleCopy = () => {
    if (!result?.message) return;
    navigator.clipboard.writeText(result.message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setResult(null);

    if (!image) {
      setError("Please choose or drag-and-drop a stego PNG image.");
      return;
    }
    if (!key.trim()) {
      setError("Please enter the secret key that was used when hiding the message.");
      return;
    }

    setBusy(true);
    try {
      const res = await extractMessage(image, key);
      setResult(res);
      setLatestExtract({
        ...res,
        stegoFilename: image.name,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not extract message. The key might be wrong, or this image does not contain a valid TrustMark payload."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">Extract Message</h1>
        <p className="page-description">
          Upload an image that contains a hidden message and enter the shared secret key. TrustMark
          will reconstruct the block order, read the frequency coefficients, and extract your text.
        </p>
      </div>

      <div className="two-col-layout">
        {/* Form Column */}
        <div className="card">
          <div className="card-header">
            <h2>1. Extraction Setup</h2>
            <span className="card-subtitle">Upload the stego image and enter the shared key</span>
          </div>

          <form onSubmit={onSubmit}>
            {/* Stego Image Upload */}
            <Dropzone
              id="receiver-stego-upload"
              label="Stego Image (PNG)"
              file={image}
              onFileSelect={(f) => {
                setImage(f);
                setResult(null);
                setError(null);
              }}
              showLastGeneratedButton={!!lastGeneratedStegoFile}
              onLoadLastGenerated={handleUseLastStego}
              disabled={busy}
            />

            {/* Secret Key Input */}
            <div className="form-group">
              <label htmlFor="receiver-key">Shared Secret Key</label>
              <div className="input-with-action">
                <input
                  id="receiver-key"
                  type={showKey ? "text" : "password"}
                  className="form-input"
                  value={key}
                  onChange={(e) => setKey(e.target.value)}
                  placeholder="Enter the secret key used during embedding"
                  autoComplete="off"
                  disabled={busy}
                />
                <button
                  type="button"
                  className="btn-input-icon"
                  onClick={() => setShowKey(!showKey)}
                  title={showKey ? "Hide key" : "Show key"}
                >
                  {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <span className="form-input-hint">
                Must match the key used when hiding the message. If the key is wrong, extraction fails.
              </span>
            </div>

            {/* Error Message */}
            {error && (
              <div className="simple-alert error">
                <AlertCircle size={18} className="flex-shrink-0" />
                <div>
                  <strong>Extraction Failed:</strong> {error}
                  <p className="mt-1 text-xs opacity-90">
                    Why did this happen? With an incorrect key, the extracted bitstream produces an
                    invalid header or CRC32 checksum mismatch. The system stops here instead of
                    showing corrupted garbage text.
                  </p>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <div className="form-actions-row">
              <button
                type="submit"
                className="btn-primary w-full"
                disabled={busy || !image || !key.trim()}
              >
                {busy ? (
                  <>
                    <span className="spinner" />
                    Extracting & Verifying CRC32…
                  </>
                ) : (
                  <>
                    <Unlock size={16} />
                    Extract Secret Message
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Output Column */}
        <div className="card">
          <div className="card-header">
            <h2>2. Extracted Secret Message</h2>
            <span className="card-subtitle">Recovered text and verification status</span>
          </div>

          {result ? (
            <div className="result-block">
              {/* Success Callout */}
              <div className="simple-callout success">
                <CheckCircle2 size={18} className="text-success flex-shrink-0" />
                <div>
                  <strong>Message Successfully Recovered!</strong>
                  <p>
                    The <code>TMK1</code> header magic, message length, and 32-bit CRC checksum all matched
                    perfectly.
                  </p>
                </div>
              </div>

              {/* Message Display Area */}
              <div className="recovered-box-wrapper">
                <div className="recovered-header">
                  <span>Recovered Text ({result.payload_bytes} bytes):</span>
                  <button
                    type="button"
                    className="btn-action-text"
                    onClick={handleCopy}
                    title="Copy message to clipboard"
                  >
                    {copied ? (
                      <>
                        <Check size={14} className="text-success" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy size={14} />
                        <span>Copy Message</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="recovered-content">
                  <pre>{result.message}</pre>
                </div>
              </div>

              {/* Extraction Stats */}
              <div className="simple-stats-grid">
                <div className="stat-card">
                  <span className="stat-card-label">Message Length</span>
                  <strong className="stat-card-val">{result.payload_bytes} bytes</strong>
                  <span className="stat-card-desc">{result.payload_bytes * 8} bits extracted</span>
                </div>

                <div className="stat-card">
                  <span className="stat-card-label">Image Grid</span>
                  <strong className="stat-card-val">
                    {result.width}×{result.height} px
                  </strong>
                  <span className="stat-card-desc">
                    {Math.floor(result.height / 8) * Math.floor(result.width / 8)} 8×8 blocks
                  </span>
                </div>

                <div className="stat-card">
                  <span className="stat-card-label">Checksum</span>
                  <strong className="stat-card-val text-success">CRC32 Valid</strong>
                  <span className="stat-card-desc">Integrity verified</span>
                </div>

                <div className="stat-card">
                  <span className="stat-card-label">Total Capacity</span>
                  <strong className="stat-card-val">{result.capacity_bytes} bytes</strong>
                  <span className="stat-card-desc">{result.capacity_bits} max bits</span>
                </div>
              </div>

              {/* Educational Note */}
              <div className="simple-callout info">
                <Info size={16} className="flex-shrink-0" />
                <p>
                  <strong>How did this work?</strong> Using your key, the receiver generated the exact same
                  HMAC keystream to read the blocks in the right order. It decoded the QIM parity of DCT
                  coefficient (2,1) and verified that the CRC32 checksum of the decoded text matches the
                  checksum stored in the header.
                </p>
              </div>
            </div>
          ) : (
            <div className="simple-empty-card">
              <KeyRound size={32} className="text-muted" />
              <h3>No Message Extracted Yet</h3>
              <p>
                Upload an encoded stego image and enter the shared key on the left, then click "Extract Secret Message".
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
