import { FormEvent, useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Lock,
  Download,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Unlock,
  Info,
  HardDrive,
} from "lucide-react";
import {
  embedMessage,
  pngBase64ToObjectUrl,
  downloadBase64Png,
  calculateTheoreticalCapacity,
  getImageDimensions,
  type EmbedResult,
} from "../api";
import { Dropzone } from "../components/Dropzone";
import { useTrustMark } from "../context/TrustMarkContext";

export function SenderPage() {
  const navigate = useNavigate();
  const { setLatestEmbed, setLastGeneratedStegoFile } = useTrustMark();

  const [image, setImage] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [key, setKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<EmbedResult | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);

  // Live image dimension and theoretical capacity calculation
  useEffect(() => {
    if (!image) {
      setDimensions(null);
      return;
    }
    getImageDimensions(image)
      .then((dim) => setDimensions(dim))
      .catch(() => setDimensions(null));
  }, [image]);

  const capacityInfo = useMemo(() => {
    if (!dimensions) return null;
    return calculateTheoreticalCapacity(dimensions.width, dimensions.height);
  }, [dimensions]);

  const messageBytes = useMemo(() => {
    return new TextEncoder().encode(message).length;
  }, [message]);

  const utilization = useMemo(() => {
    if (!capacityInfo || capacityInfo.maxPayloadBytes <= 0) return 0;
    return Math.min(100, (messageBytes / capacityInfo.maxPayloadBytes) * 100);
  }, [capacityInfo, messageBytes]);

  const isOversized = useMemo(() => {
    if (!capacityInfo) return false;
    return messageBytes > capacityInfo.maxPayloadBytes;
  }, [capacityInfo, messageBytes]);

  // Handle object URL for result
  useEffect(() => {
    if (!result) {
      setPreview(null);
      return;
    }
    const url = pngBase64ToObjectUrl(result.stego_png_base64);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [result]);

  const loadSampleCover = async () => {
    setError(null);
    try {
      const response = await fetch("/sample-cover.png");
      if (!response.ok) throw new Error("Could not load sample cover image");
      const blob = await response.blob();
      const file = new File([blob], "sample-cover.png", { type: "image/png" });
      setImage(file);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load sample image");
    }
  };

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setResult(null);

    if (!image) {
      setError("Please choose or drag-and-drop a PNG cover image.");
      return;
    }
    if (!key.trim()) {
      setError("Please enter a shared secret key. You will need this key to extract the message.");
      return;
    }
    if (!message.trim()) {
      setError("Please type a message to hide in the image.");
      return;
    }
    if (isOversized) {
      setError(
        `Your message (${messageBytes} bytes) exceeds the image's capacity (${capacityInfo?.maxPayloadBytes} bytes). Please shorten the message or use a larger image.`
      );
      return;
    }

    setBusy(true);
    try {
      const res = await embedMessage(image, message, key);
      setResult(res);

      // Convert base64 to File for context
      const binary = atob(res.stego_png_base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const stegoBlob = new Blob([bytes], { type: "image/png" });
      const stegoFile = new File([stegoBlob], "trustmark-stego.png", { type: "image/png" });
      setLastGeneratedStegoFile(stegoFile);

      setLatestEmbed({
        ...res,
        coverFilename: image.name,
        messageSnippet: message.slice(0, 30),
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Embedding failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">Hide Message</h1>
        <p className="page-description">
          Upload an image, type a secret message, and provide a secret key. TrustMark embeds the text
          into the image's 8×8 DCT frequency blocks without changing visual appearance.
        </p>
      </div>

      <div className="two-col-layout">
        {/* Form Column */}
        <div className="card">
          <div className="card-header">
            <h2>1. Embedding Setup</h2>
            <span className="card-subtitle">Select image, enter text, and choose a secret key</span>
          </div>

          <form onSubmit={onSubmit}>
            {/* Cover Image Dropzone */}
            <Dropzone
              id="sender-cover-upload"
              label="Cover Image (PNG)"
              file={image}
              onFileSelect={(f) => {
                setImage(f);
                setResult(null);
                setError(null);
              }}
              showSampleButton={true}
              sampleButtonLabel="Use Sample Cover"
              onLoadSample={loadSampleCover}
              disabled={busy}
            />

            {/* Capacity Estimation Widget */}
            {capacityInfo && (
              <div className="capacity-widget">
                <div className="capacity-row">
                  <span>
                    Image Size: <strong>{dimensions?.width}×{dimensions?.height} px</strong> ({capacityInfo.totalBlocks} 8×8 blocks)
                  </span>
                  <span>
                    Max Message: <strong>{capacityInfo.maxPayloadBytes} bytes</strong>
                  </span>
                </div>

                <div className="progress-bar-track">
                  <div
                    className={`progress-bar-fill ${
                      isOversized ? "danger" : utilization > 80 ? "warn" : "normal"
                    }`}
                    style={{ width: `${Math.min(100, Math.max(2, utilization))}%` }}
                  />
                </div>
                <div className="capacity-footer">
                  <span>
                    Message length: <strong>{messageBytes}</strong> / {capacityInfo.maxPayloadBytes} bytes (
                    {utilization.toFixed(1)}% used)
                  </span>
                  {isOversized && <span className="text-danger font-bold">Too large!</span>}
                </div>
              </div>
            )}

            {/* Secret Message Input */}
            <div className="form-group">
              <div className="label-with-counter">
                <label htmlFor="secret-message">Secret Message</label>
                <span className="char-counter">
                  {messageBytes} B {capacityInfo ? `/ ${capacityInfo.maxPayloadBytes} B max` : ""}
                </span>
              </div>
              <textarea
                id="secret-message"
                className={`form-textarea ${isOversized ? "input-error" : ""}`}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type your secret message here..."
                rows={4}
                disabled={busy}
              />
              <span className="form-input-hint">
                Plain UTF-8 text. Includes a 12-byte header with a CRC32 checksum for verification.
              </span>
            </div>

            {/* Shared Secret Key Input */}
            <div className="form-group">
              <label htmlFor="secret-key">Shared Secret Key</label>
              <div className="input-with-action">
                <input
                  id="secret-key"
                  type={showKey ? "text" : "password"}
                  className="form-input"
                  value={key}
                  onChange={(e) => setKey(e.target.value)}
                  placeholder="e.g. my-secret-key-123"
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
                The key is not saved in the image. It determines which blocks hold your message bits.
              </span>
            </div>

            {/* Error Message */}
            {error && (
              <div className="simple-alert error">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            {/* Action Button */}
            <div className="form-actions-row">
              <button
                type="submit"
                className="btn-primary w-full"
                disabled={busy || isOversized || !image || !message.trim() || !key.trim()}
              >
                {busy ? (
                  <>
                    <span className="spinner" />
                    Embedding Message into DCT Frequencies…
                  </>
                ) : (
                  <>
                    <Lock size={16} />
                    Embed Message & Generate Image
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Output Column */}
        <div className="card">
          <div className="card-header">
            <h2>2. Generated Stego Image</h2>
            <span className="card-subtitle">Download your image or verify its quality</span>
          </div>

          {result && preview ? (
            <div className="result-block">
              {/* Image Preview */}
              <div className="image-preview-box">
                <img src={preview} alt="Generated stego image" className="preview-image" />
                <div className="preview-tag">
                  <CheckCircle2 size={12} />
                  <span>Stego Image Created</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="button-group">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => downloadBase64Png(result.stego_png_base64, "trustmark-stego.png")}
                >
                  <Download size={15} />
                  Download Stego Image
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => navigate("/extract")}
                  title="Test extraction of this image in Extract Message tab"
                >
                  <Unlock size={15} />
                  Test in Extract Tab
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => navigate("/quality")}
                  title="Compare original cover and stego in Image Quality tab"
                >
                  <Sparkles size={15} />
                  Check Quality
                </button>
              </div>

              {/* Real Metrics Summary */}
              <div className="simple-stats-grid">
                <div className="stat-card">
                  <span className="stat-card-label">Message Size</span>
                  <strong className="stat-card-val">{result.payload_bytes} bytes</strong>
                  <span className="stat-card-desc">
                    {((result.payload_bits / result.capacity_bits) * 100).toFixed(1)}% of capacity used
                  </span>
                </div>

                <div className="stat-card">
                  <span className="stat-card-label">Total Capacity</span>
                  <strong className="stat-card-val">{result.capacity_bytes} bytes</strong>
                  <span className="stat-card-desc">{result.capacity_bits} available blocks</span>
                </div>

                <div className="stat-card">
                  <span className="stat-card-label">MSE (Pixel Error)</span>
                  <strong className="stat-card-val font-mono">{result.mse.toFixed(3)}</strong>
                  <span className="stat-card-desc">Average difference (lower is better)</span>
                </div>

                <div className="stat-card">
                  <span className="stat-card-label">PSNR Quality</span>
                  <strong className="stat-card-val font-mono">
                    {result.psnr_infinite ? "∞ (Identical)" : `${result.psnr?.toFixed(2)} dB`}
                  </strong>
                  <span className="stat-card-desc">&gt;40 dB is virtually invisible</span>
                </div>
              </div>

              {/* Short explanation for students */}
              <div className="simple-callout info">
                <Info size={16} />
                <div>
                  <strong>Understanding these results:</strong>
                  <p>
                    <strong>MSE:</strong> Measures how much pixels shifted on average. An MSE of{" "}
                    {result.mse.toFixed(3)} means changes are minimal.
                  </p>
                  <p>
                    <strong>PSNR:</strong> Measures peak signal-to-noise ratio in decibels. Because PSNR is{" "}
                    {result.psnr_infinite ? "infinite" : `${result.psnr?.toFixed(1)} dB`} (well above 40 dB),
                    the hidden message is imperceptible to human vision.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="simple-empty-card">
              <HardDrive size={32} className="text-muted" />
              <h3>No Stego Image Yet</h3>
              <p>
                Fill out the form on the left with an image, message, and secret key, then click "Embed Message"
                to see your generated image here.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
