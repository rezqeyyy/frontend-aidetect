import type { DetectionResult, ModelInfo } from "../entities/detection";
import type { EvaluationReport } from "../entities/evaluation";

/** Port implemented by the infrastructure layer (e.g. the FastAPI client). */
export interface DetectionRepository {
  detect(file: File, signal?: AbortSignal): Promise<DetectionResult>;
  getModelInfo(signal?: AbortSignal): Promise<ModelInfo>;
  /** Resolves to null while the model has not been evaluated yet. */
  getEvaluation(signal?: AbortSignal): Promise<EvaluationReport | null>;
}
