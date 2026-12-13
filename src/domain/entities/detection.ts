export type Verdict = "real" | "ai_generated";

export type ArchitectureId = "cnn" | "vit" | "hybrid";

export interface ModelInfo {
  architecture: ArchitectureId;
  displayName: string;
  parameters: number;
  inputSize: number;
  trainedOn: string | null;
  seed: number | null;
  demoMode: boolean;
  testMetrics: Partial<Record<MetricKey, number>>;
}

export interface DetectionResult {
  verdict: Verdict;
  /** Probability of the predicted class, 0.5–1. */
  confidence: number;
  probabilities: { real: number; aiGenerated: number };
  inferenceMs: number;
  image: { width: number; height: number };
  model: ModelInfo;
  /** Which part of the image is AI. Null when the backend has no localiser loaded. */
  analysis: RegionAnalysis | null;
  /** Small JPEG of the upload made by the server (data URL), for browsers that can't display the file. */
  preview: string | null;
}

/** real = no AI area, ai_generated = whole image, edited = real photo with an AI-generated part. */
export type RegionVerdict = "real" | "ai_generated" | "edited";

/** Box in 0..1 image coordinates (x, y = top-left). */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AiRegion {
  box: Box;
  /** Mean AI probability of the tokens in the region. */
  score: number;
  peak: number;
  /** Share of the whole image, 0..1. */
  area: number;
}

export interface RegionAnalysis {
  verdict: RegionVerdict;
  probabilities: { real: number; aiGenerated: number; edited: number };
  /** Share of the image at or above the threshold, 0..1. */
  aiArea: number;
  /** AI probability per 16 x 16 patch, row-major, covering the whole image. */
  heatmap: { rows: number; cols: number; values: number[][] };
  /** Largest first, at most 5. */
  regions: AiRegion[];
  threshold: number;
  inferenceMs: number;
}

export type MetricKey = "accuracy" | "precision" | "recall" | "f1" | "auc";
