export type ImageStats = {
  width: number;
  height: number;
  channels: number;
  mean: number;
  std: number;
  min: number;
  max: number;
};

export type EmbedResult = {
  stego_png_base64: string;
  mime: string;
  width: number;
  height: number;
  payload_bytes: number;
  payload_bits: number;
  capacity_bits: number;
  capacity_bytes: number;
  mse: number;
  psnr: number | null;
  psnr_infinite: boolean;
  cover_stats: ImageStats;
  stego_stats: ImageStats;
  disclaimer: string;
};

export type ExtractResult = {
  message: string;
  payload_bytes: number;
  capacity_bits: number;
  capacity_bytes: number;
  width: number;
  height: number;
  stego_stats: ImageStats;
};

export type AnalyzeResult = {
  capacity_bits: number;
  capacity_bytes: number;
  cover_stats: ImageStats;
  payload_bytes: number | null;
  mse: number | null;
  psnr: number | null;
  psnr_infinite: boolean;
  stego_stats: ImageStats | null;
  extracted: boolean;
  fits?: boolean;
};

export type CompareResult = {
  width: number;
  height: number;
  channels: number;
  mse: number;
  psnr: number | null;
  psnr_infinite: boolean;
  rmse: number;
  mae: number;
  max_difference: number;
  identical: boolean;
  heatmap_base64: string;
  cover_file_size: number;
  stego_file_size: number;
  cover_stats: ImageStats;
  stego_stats: ImageStats;
};

export type LsbStats = {
  total_pixels: number;
  ones_count: number;
  zeros_count: number;
  ones_ratio: number;
  chi_square_stat: number;
  degrees_of_freedom: number;
};

export type DctStats = {
  total_blocks: number;
  mean_lattice_distance: number;
  lattice_alignment_pct: number;
  even_q_count: number;
  odd_q_count: number;
  coeff_min: number;
  coeff_max: number;
  coeff_mean: number;
  coeff_std: number;
};

export type SteganalysisResult = {
  width: number;
  height: number;
  channels: number;
  file_size: number;
  capacity_bits: number;
  capacity_bytes: number;
  header_overhead_bits: number;
  channel_stats: ImageStats;
  histogram: number[];
  lsb_stats: LsbStats;
  dct_stats: DctStats;
  notes: string[];
};

const API_BASE = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  ""
).replace(/\/+$/, "");

function apiUrl(endpoint: string): string {
  const clean = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  return `${API_BASE}${clean}`;
}

async function parseError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: string };
    if (body.detail) return body.detail;
  } catch {
    /* ignore */
  }
  return `Request failed (${response.status})`;
}

export async function embedMessage(
  image: File,
  message: string,
  key: string,
): Promise<EmbedResult> {
  const form = new FormData();
  form.append("image", image);
  form.append("message", message);
  form.append("key", key);
  const response = await fetch(apiUrl("/api/embed"), { method: "POST", body: form });
  if (!response.ok) throw new Error(await parseError(response));
  return (await response.json()) as EmbedResult;
}

export async function extractMessage(image: File, key: string): Promise<ExtractResult> {
  const form = new FormData();
  form.append("image", image);
  form.append("key", key);
  const response = await fetch(apiUrl("/api/extract"), { method: "POST", body: form });
  if (!response.ok) throw new Error(await parseError(response));
  return (await response.json()) as ExtractResult;
}

export async function analyzeImages(params: {
  cover: File;
  stego?: File | null;
  key?: string;
  message?: string;
}): Promise<AnalyzeResult> {
  const form = new FormData();
  form.append("cover", params.cover);
  if (params.stego) form.append("stego", params.stego);
  if (params.key) form.append("key", params.key);
  if (params.message !== undefined) form.append("message", params.message);
  const response = await fetch(apiUrl("/api/analyze"), { method: "POST", body: form });
  if (!response.ok) throw new Error(await parseError(response));
  return (await response.json()) as AnalyzeResult;
}

export async function compareImages(cover: File, stego: File): Promise<CompareResult> {
  const form = new FormData();
  form.append("cover", cover);
  form.append("stego", stego);
  const response = await fetch(apiUrl("/api/compare"), { method: "POST", body: form });
  if (!response.ok) throw new Error(await parseError(response));
  return (await response.json()) as CompareResult;
}

export async function runSteganalysis(image: File): Promise<SteganalysisResult> {
  const form = new FormData();
  form.append("image", image);
  const response = await fetch(apiUrl("/api/steganalysis"), { method: "POST", body: form });
  if (!response.ok) throw new Error(await parseError(response));
  return (await response.json()) as SteganalysisResult;
}

export function pngBase64ToObjectUrl(b64: string): string {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return URL.createObjectURL(new Blob([bytes], { type: "image/png" }));
}

export function downloadBase64Png(b64: string, filename: string): void {
  const url = pngBase64ToObjectUrl(b64);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function getImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to load image preview"));
    };
    img.src = url;
  });
}

export function calculateTheoreticalCapacity(width: number, height: number) {
  const rows = Math.floor(height / 8);
  const cols = Math.floor(width / 8);
  const totalBlocks = rows * cols;
  const capacityBits = totalBlocks;
  const headerOverheadBits = 96; // 12 bytes
  const maxPayloadBytes = capacityBits >= headerOverheadBits ? Math.floor((capacityBits - headerOverheadBits) / 8) : 0;
  return { rows, cols, totalBlocks, capacityBits, maxPayloadBytes };
}
