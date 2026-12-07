import { useState, useMemo } from "react";

interface HistogramChartProps {
  data: number[];
  mean?: number;
  std?: number;
  height?: number;
}

export function HistogramChart({ data, mean, std, height = 140 }: HistogramChartProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const { maxVal, totalPixels, peakIntensity } = useMemo(() => {
    let max = 1;
    let sum = 0;
    let peak = 0;
    for (let i = 0; i < data.length; i++) {
      const v = data[i] || 0;
      sum += v;
      if (v > max) {
        max = v;
        peak = i;
      }
    }
    return { maxVal: max, totalPixels: sum, peakIntensity: peak };
  }, [data]);

  const svgWidth = 512;
  const barWidth = svgWidth / 256;

  return (
    <div className="histogram-container">
      <div className="histogram-header">
        <div className="histogram-title">Luminance Intensity Histogram (0–255)</div>
        <div className="histogram-meta-badge">
          {hoverIndex !== null ? (
            <span>
              Intensity: <strong>{hoverIndex}</strong> | Frequency:{" "}
              <strong>{data[hoverIndex]?.toLocaleString()}</strong> (
              {totalPixels > 0 ? ((data[hoverIndex] / totalPixels) * 100).toFixed(2) : 0}%)
            </span>
          ) : (
            <span>
              Peak: <strong>{peakIntensity}</strong> | Pixels:{" "}
              <strong>{totalPixels.toLocaleString()}</strong>
            </span>
          )}
        </div>
      </div>

      <div className="histogram-svg-wrapper">
        <svg
          viewBox={`0 0 ${svgWidth} ${height}`}
          className="histogram-svg"
          preserveAspectRatio="none"
          onMouseLeave={() => setHoverIndex(null)}
        >
          <defs>
            <linearGradient id="histGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.85" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.2" />
            </linearGradient>
            <linearGradient id="histHoverGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--cyan)" stopOpacity="1" />
              <stop offset="100%" stopColor="var(--cyan)" stopOpacity="0.5" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          <line
            x1="0"
            y1={height - 1}
            x2={svgWidth}
            y2={height - 1}
            stroke="var(--line)"
            strokeWidth="1"
          />
          <line
            x1="0"
            y1={height / 2}
            x2={svgWidth}
            y2={height / 2}
            stroke="var(--line)"
            strokeDasharray="4 4"
            strokeOpacity="0.5"
          />

          {/* Histogram Bars */}
          {data.map((val, i) => {
            const barH = (val / maxVal) * (height - 6);
            const x = i * barWidth;
            const y = height - barH - 1;
            const isHovered = hoverIndex === i;

            return (
              <rect
                key={i}
                x={x}
                y={y}
                width={barWidth + 0.2}
                height={Math.max(barH, 1)}
                fill={isHovered ? "url(#histHoverGrad)" : "url(#histGrad)"}
                onMouseEnter={() => setHoverIndex(i)}
                style={{ cursor: "crosshair" }}
              />
            );
          })}

          {/* Mean indicator line */}
          {mean !== undefined && (
            <g>
              <line
                x1={mean * barWidth}
                y1={0}
                x2={mean * barWidth}
                y2={height}
                stroke="var(--warn)"
                strokeWidth="1.5"
                strokeDasharray="3 2"
              />
            </g>
          )}
        </svg>
      </div>

      <div className="histogram-axis-labels">
        <span>0 (Black)</span>
        <span>64 (Dark)</span>
        <span>128 (Midtone)</span>
        <span>192 (Light)</span>
        <span>255 (White)</span>
      </div>

      {mean !== undefined && std !== undefined && (
        <div className="histogram-footer-legend">
          <span className="legend-indicator mean">
            <span className="dot mean-dot" /> Mean: {mean.toFixed(1)}
          </span>
          <span className="legend-indicator std">
            <span className="dot std-dot" /> Std Dev: {std.toFixed(1)}
          </span>
          <span className="legend-indicator">
            <span className="dot active-dot" /> 256 Linear Bins
          </span>
        </div>
      )}
    </div>
  );
}

