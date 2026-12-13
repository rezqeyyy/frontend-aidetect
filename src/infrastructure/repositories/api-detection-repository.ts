import type {
  AiRegion,
  ArchitectureId,
  DetectionResult,
  MetricKey,
  ModelInfo,
  RegionAnalysis,
  RegionVerdict,
  Verdict,
} from "@/domain/entities/detection";
import type { EvaluationReport } from "@/domain/entities/evaluation";
import type { DetectionRepository } from "@/domain/repositories/detection-repository";

import type { HttpClient } from "../http/http-client";

/** Wire format of the FastAPI backend (snake_case). */
interface ModelInfoDto {
  architecture: ArchitectureId;
  display_name: string;
  parameters: number;
  input_size: number;
  trained_on: string | null;
  seed: number | null;
  demo_mode: boolean;
  test_metrics: Partial<Record<MetricKey, number>>;
}

interface DetectionDto {
  label: Verdict;
  confidence: number;
  probabilities: { real: number; ai_generated: number };
  inference_ms: number;
  image: { width: number; height: number };
  model: ModelInfoDto;
  /** Missing on older backends, null when no localiser is loaded. */
  analysis?: RegionAnalysisDto | null;
  /** data:image/jpeg;base64,... (asked for with ?preview=true) */
  preview?: string | null;
}

interface RegionAnalysisDto {
  verdict: RegionVerdict;
  probabilities: { real: number; ai_generated: number; edited: number };
  ai_area: number;
  heatmap: { rows: number; cols: number; values: number[][] };
  regions: AiRegion[];
  threshold: number;
  inference_ms: number;
}

interface EvaluationDto {
  available: boolean;
  report: EvaluationReport | null;
}

const toModelInfo = (d: ModelInfoDto): ModelInfo => ({
  architecture: d.architecture,
  displayName: d.display_name,
  parameters: d.parameters,
  inputSize: d.input_size,
  trainedOn: d.trained_on,
  seed: d.seed,
  demoMode: d.demo_mode,
  testMetrics: d.test_metrics,
});

const toRegionAnalysis = (d: RegionAnalysisDto): RegionAnalysis => ({
  verdict: d.verdict,
  probabilities: { real: d.probabilities.real, aiGenerated: d.probabilities.ai_generated, edited: d.probabilities.edited },
  aiArea: d.ai_area,
  heatmap: d.heatmap,
  regions: d.regions,
  threshold: d.threshold,
  inferenceMs: d.inference_ms,
});

export class ApiDetectionRepository implements DetectionRepository {
  constructor(private readonly http: HttpClient) {}

  async detect(file: File, signal?: AbortSignal): Promise<DetectionResult> {
    const form = new FormData();
    form.append("file", file);
    // preview=true: the server also returns a small JPEG, used when this browser can't display the file itself.
    const d = await this.http.request<DetectionDto>("/api/v1/detect?preview=true", { method: "POST", body: form, signal });
    return {
      verdict: d.label,
      confidence: d.confidence,
      probabilities: { real: d.probabilities.real, aiGenerated: d.probabilities.ai_generated },
      inferenceMs: d.inference_ms,
      image: d.image,
      model: toModelInfo(d.model),
      analysis: d.analysis ? toRegionAnalysis(d.analysis) : null,
      preview: d.preview ?? null,
    };
  }

  async getModelInfo(signal?: AbortSignal): Promise<ModelInfo> {
    return toModelInfo(await this.http.request<ModelInfoDto>("/api/v1/model", { signal }));
  }

  async getEvaluation(signal?: AbortSignal): Promise<EvaluationReport | null> {
    const d = await this.http.request<EvaluationDto>("/api/v1/evaluation", { signal });
    return d.available ? d.report : null;
  }
}
