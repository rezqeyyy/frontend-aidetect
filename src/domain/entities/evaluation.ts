import type { ArchitectureId, MetricKey } from "./detection";

/** Mirrors results.json exported by notebooks/train_models.ipynb. */
export interface MeanStd {
  mean: number;
  std: number;
}

export type DatasetId = "cifake" | "genimage";

export interface DatasetResult extends Record<MetricKey, MeanStd> {
  /** [[TN, FP], [FN, TP]], averaged over seeds. Positive class = AI-generated. */
  confusion_matrix: [[number, number], [number, number]];
}

export interface GeneralizationEntry {
  accuracy: MeanStd;
  auc: MeanStd;
  f1: MeanStd;
  seen_in_training: boolean;
}

export interface ModelEvaluation {
  arch: ArchitectureId;
  display_name: string;
  parameters: number;
  inference_ms: { gpu: MeanStd | null; cpu: MeanStd };
  results: Partial<Record<DatasetId, DatasetResult>>;
  generalization: Record<string, GeneralizationEntry>;
  robustness: Record<string, { accuracy: MeanStd; auc: MeanStd; f1: MeanStd }>;
}

export interface PreviousStudy {
  study: string;
  method: string;
  dataset: DatasetId;
  accuracy: number;
}

export interface EvaluationReport {
  generated_at: string;
  config: {
    seeds: number[];
    epochs: number;
    early_stopping_patience: number;
    batch_size: number;
    lr: number;
    weight_decay: number;
    optimizer: string;
    cifake_train_fraction: number;
    jpeg_qualities: number[];
    selection_metric: MetricKey;
  };
  datasets: Partial<Record<DatasetId, { train: number; val: number; test: number; generators?: Record<string, number> }>>;
  generalization_train_generators: string[];
  models: ModelEvaluation[];
  deployed: { arch: ArchitectureId; dataset: DatasetId; seed: number; selection_metric: MetricKey };
  previous_studies: PreviousStudy[];
}
