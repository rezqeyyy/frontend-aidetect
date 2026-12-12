import { DetectImageUseCase } from "@/application/use-cases/detect-image";
import { GetEvaluationUseCase } from "@/application/use-cases/get-evaluation";
import { GetModelInfoUseCase } from "@/application/use-cases/get-model-info";

import { HttpClient } from "../http/http-client";
import { ApiDetectionRepository } from "../repositories/api-detection-repository";

/** Composition root: the only place that knows which implementations are used. */
const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

const repository = new ApiDetectionRepository(new HttpClient(API_URL));

export const container = {
  detectImage: new DetectImageUseCase(repository),
  getModelInfo: new GetModelInfoUseCase(repository),
  getEvaluation: new GetEvaluationUseCase(repository),
};
