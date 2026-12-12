import type { AiRegion, Box, RegionAnalysis } from "@/domain/entities/detection";

/** Exported files use fixed colours so they look the same in light and dark mode. */
const AI_RGB = "184, 33, 90";
const INK = "#16202d";

/** Opacity of one heat-map cell: invisible well below the threshold, up to 0.7 at certainty. */
export function heatAlpha(p: number, threshold: number): number {
  const floor = threshold * 0.6;
  if (p < floor) return 0;
  return Math.min(0.7, 0.12 + (0.58 * (p - floor)) / Math.max(1e-6, 1 - floor));
}

/** Grow a box by `pad` (share of the image) on every side, clamped to the image. */
export function padBox(b: Box, pad: number): Box {
  const x = Math.max(0, b.x - pad);
  const y = Math.max(0, b.y - pad);
  return { x, y, w: Math.min(1, b.x + b.w + pad) - x, h: Math.min(1, b.y + b.h + pad) - y };
}

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image load failed"));
    img.src = url;
  });
}

/** Cropped close-ups of each region as data URLs (longest side `maxSide` px). */
export function cropRegions(img: HTMLImageElement, regions: AiRegion[], maxSide = 240): string[] {
  const W = img.naturalWidth;
  const H = img.naturalHeight;
  return regions.map((r) => {
    const b = padBox(r.box, 0.04);
    const sw = Math.max(1, b.w * W);
    const sh = Math.max(1, b.h * H);
    const scale = Math.min(3, maxSide / Math.max(sw, sh)); // small regions are enlarged, at most 3x
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(sw * scale);
    canvas.height = Math.round(sh * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, b.x * W, b.y * H, sw, sh, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.9);
  });
}

/** The original image with the heat map, numbered region boxes and a caption, as a PNG blob. */
export async function renderAnnotated(img: HTMLImageElement, analysis: RegionAnalysis, caption: string): Promise<Blob> {
  const W = img.naturalWidth;
  const H = img.naturalHeight;
  const bar = Math.round(Math.max(36, W / 22));
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H + bar;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas unavailable");

  ctx.drawImage(img, 0, 0, W, H);

  const { rows, cols, values } = analysis.heatmap;
  const cw = W / cols;
  const ch = H / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = heatAlpha(values[r][c], analysis.threshold);
      if (!a) continue;
      ctx.fillStyle = `rgba(${AI_RGB}, ${a})`;
      ctx.fillRect(Math.floor(c * cw), Math.floor(r * ch), Math.ceil(cw), Math.ceil(ch));
    }
  }

  const lw = Math.max(2, Math.round(W / 280));
  const font = Math.max(12, Math.round(W / 45));
  ctx.font = `600 ${font}px "IBM Plex Sans", system-ui, sans-serif`;
  ctx.textBaseline = "middle";
  analysis.regions.forEach((reg, i) => {
    const x = reg.box.x * W;
    const y = reg.box.y * H;
    ctx.lineWidth = lw;
    ctx.strokeStyle = "#fff";
    ctx.strokeRect(x, y, reg.box.w * W, reg.box.h * H);
    ctx.lineWidth = lw / 2;
    ctx.strokeStyle = `rgb(${AI_RGB})`;
    ctx.strokeRect(x, y, reg.box.w * W, reg.box.h * H);
    const tag = `${i + 1} · ${Math.round(reg.score * 100)}%`;
    const tw = ctx.measureText(tag).width + font * 0.8;
    const th = font * 1.5;
    const ty = y >= th ? y - th : y;
    ctx.fillStyle = `rgb(${AI_RGB})`;
    ctx.fillRect(x, ty, tw, th);
    ctx.fillStyle = "#fff";
    ctx.fillText(tag, x + font * 0.4, ty + th / 2);
  });

  ctx.fillStyle = "#fff";
  ctx.fillRect(0, H, W, bar);
  ctx.fillStyle = INK;
  ctx.font = `500 ${Math.round(bar * 0.42)}px "IBM Plex Sans", system-ui, sans-serif`;
  ctx.fillText(caption, bar * 0.35, H + bar / 2, W - bar * 0.7);

  return await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("export failed"))), "image/png"),
  );
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
