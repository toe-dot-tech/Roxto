export type CheckKind = "unit" | "static" | "property" | "integration";

export interface ResourceLimits {
  readonly timeoutSeconds: number;
  readonly memoryMegabytes: number;
  readonly cpuMillicores: number;
  readonly outputKilobytes: number;
}

export interface ChallengeCheck {
  readonly id: string;
  readonly kind: CheckKind;
  readonly weight: number;
  readonly required: boolean;
}

export interface ChallengeManifest {
  readonly schemaVersion: 1;
  readonly id: string;
  readonly version: string;
  readonly title: string;
  readonly summary: string;
  readonly language: string;
  readonly difficulty: "beginner" | "intermediate" | "advanced" | "expert";
  readonly limits: ResourceLimits;
  readonly checks: readonly ChallengeCheck[];
}

export interface CheckOutcome {
  readonly checkId: string;
  readonly status: "passed" | "failed" | "skipped" | "error";
  readonly score: number;
  readonly durationMilliseconds: number;
  readonly message?: string;
}

export interface EvaluationProvenance {
  readonly challengeId: string;
  readonly challengeVersion: string;
  readonly verifierVersion: string;
  readonly fixtureSha256: string;
  readonly runnerImageDigest?: string;
}
