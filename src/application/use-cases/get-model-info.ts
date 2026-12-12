import type { ModelInfo } from "@/domain/entities/detection";
import type { DetectionRepository } from "@/domain/repositories/detection-repository";

export class GetModelInfoUseCase {
  constructor(private readonly repository: DetectionRepository) {}

  execute(signal?: AbortSignal): Promise<ModelInfo> {
    return this.repository.getModelInfo(signal);
  }
}
