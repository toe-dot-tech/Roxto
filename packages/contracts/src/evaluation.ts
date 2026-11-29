import type { CheckOutcome, EvaluationProvenance } from "./challenge.js";

export type EvaluationState =
  | "queued"
  | "validating"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

export interface EvaluationRecord {
  readonly id: string;
  readonly submissionId: string;
  readonly state: EvaluationState;
  readonly provenance: EvaluationProvenance;
  readonly outcomes: readonly CheckOutcome[];
  readonly score: number | null;
  readonly createdAt: string;
  readonly completedAt?: string;
}

export interface EvaluationSummary {
  readonly evaluationId: string;
  readonly state: EvaluationState;
  readonly score: number | null;
  readonly passedChecks: number;
  readonly totalChecks: number;
}
