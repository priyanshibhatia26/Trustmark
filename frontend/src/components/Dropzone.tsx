import React, { useRef, useState } from "react";
import { UploadCloud, X, FileCheck, RefreshCw } from "lucide-react";
import { getImageDimensions } from "../api";

interface DropzoneProps {
  label: string;
  sublabel?: string;
  accept?: string;
  file: File | null;
  onFileSelect: (file: File | null) => void;
  showSampleButton?: boolean;
  sampleButtonLabel?: string;
  onLoadSample?: () => void;
  showLastGeneratedButton?: boolean;
  onLoadLastGenerated?: () => void;
  disabled?: boolean;
  id?: string;
}

export function Dropzone({
  label,
  sublabel = "Supports PNG up to 8 MB (min 64×64px)",
  accept = "image/png",
  file,
  onFileSelect,
  showSampleButton = false,
  sampleButtonLabel = "Use Sample Cover",
  onLoadSample,
  showLastGeneratedButton = false,
  onLoadLastGenerated,
  disabled = false,
  id = "file-upload",
}: DropzoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      setDimensions(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);

    getImageDimensions(file)
      .then((dim) => setDimensions(dim))
      .catch(() => setDimensions(null));

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    if (disabled) return;
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      onFileSelect(files[0]);
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onFileSelect(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="dropzone-wrapper">
      <div className="dropzone-header-row">
        <label htmlFor={id} className="dropzone-label">
          {label}
        </label>
        <div className="dropzone-actions-top">
          {showSampleButton && onLoadSample && !file && (
            <button
              type="button"
              className="btn-action-text"
              onClick={onLoadSample}
              disabled={disabled}
              title="Load standard sample cover PNG"
            >
              <RefreshCw size={13} />
              {sampleButtonLabel}
            </button>
          )}
          {showLastGeneratedButton && onLoadLastGenerated && !file && (
            <button
              type="button"
              className="btn-action-text"
              onClick={onLoadLastGenerated}
              disabled={disabled}
              title="Use the stego image generated in this session"
            >
              <FileCheck size={13} />
              Use Last Stego
            </button>
          )}
        </div>
      </div>

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        style={{ display: "none" }}
        disabled={disabled}
        onChange={(e) => {
          const selected = e.target.files?.[0] ?? null;
          onFileSelect(selected);
        }}
      />

      {file && previewUrl ? (
        <div className="dropzone-preview-card">
          <div className="dropzone-thumbnail-wrap">
            <img src={previewUrl} alt="Upload preview" className="dropzone-thumbnail" />
          </div>
          <div className="dropzone-preview-info">
            <div className="dropzone-file-name" title={file.name}>
              {file.name}
            </div>
            <div className="dropzone-meta">
              <span>{formatFileSize(file.size)}</span>
              {dimensions && (
                <>
                  <span className="dot-sep">•</span>
                  <span>
                    {dimensions.width}×{dimensions.height} px
                  </span>
                  <span className="dot-sep">•</span>
                  <span>
                    {Math.floor(dimensions.height / 8) * Math.floor(dimensions.width / 8)} blocks
                  </span>
                </>
              )}
            </div>
          </div>
          <div className="dropzone-preview-actions">
            <button
              type="button"
              className="btn-change-file"
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
            >
              Replace
            </button>
            <button
              type="button"
              className="btn-clear-file"
              onClick={handleClear}
              title="Remove file"
              disabled={disabled}
            >
              <X size={16} />
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`dropzone-box ${isDragOver ? "drag-over" : ""} ${disabled ? "disabled" : ""}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => !disabled && inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
        >
          <div className="dropzone-icon">
            <UploadCloud size={28} />
          </div>
          <div className="dropzone-text-main">
            <strong>Click to browse</strong> or drag & drop PNG file here
          </div>
          <div className="dropzone-text-sub">{sublabel}</div>
        </div>
      )}
    </div>
  );
}
