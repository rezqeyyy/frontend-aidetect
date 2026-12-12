import type { DetectionResult } from "@/domain/entities/detection";
import type { DetectionRepository } from "@/domain/repositories/detection-repository";

import { validateImageFile } from "../validation/image-file-rules";

export class DetectImageUseCase {
  constructor(private readonly repository: DetectionRepository) {}

  async execute(file: File, signal?: AbortSignal): Promise<DetectionResult> {
    validateImageFile(file);
    return this.repository.detect(file, signal);
  }
}
