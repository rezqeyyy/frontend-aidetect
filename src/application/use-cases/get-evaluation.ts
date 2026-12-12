import type { EvaluationReport } from "@/domain/entities/evaluation";
import type { DetectionRepository } from "@/domain/repositories/detection-repository";

export class GetEvaluationUseCase {
  constructor(private readonly repository: DetectionRepository) {}

  execute(signal?: AbortSignal): Promise<EvaluationReport | null> {
    return this.repository.getEvaluation(signal);
  }
}
