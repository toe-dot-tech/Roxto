import type { Challenge } from "./types";

export const seedChallenges: Challenge[] = [
  {
    id: "reject-boolean-schema-version",
    title: "Reject boolean challenge schema versions",
    summary: "Close a Python type-coercion edge case that lets true pass as schema version 1.",
    description: "Python treats bool as a subclass of int, and True compares equal to 1. The current manifest validator therefore accepts a boolean schemaVersion even though the contract requires the integer version 1. Add a regression test and reject booleans explicitly without weakening normal integer validation.",
    language: "Python",
    difficulty: "intermediate",
    category: "Bug fix",
    estimatedMinutes: 35,
    tags: ["Python", "Validation", "Edge Cases", "Testing"],
    starterPath: "services/evaluator/src/patchforge_evaluator/manifest.py",
    cloneUrl: "https://github.com/toe-dot-tech/Roxto.git",
    instructions: [
      "Clone the repository and inspect manifest.py and test_manifest.py.",
      "Add a regression test showing that schemaVersion=True must be rejected.",
      "Keep schemaVersion=1 valid and reject booleans explicitly.",
      "Use a precise ManifestError message for an invalid schema version.",
      "Run pytest from services/evaluator after installing the test extra.",
      "Submit a unified diff and explain the Python bool/int relationship."
    ],
    createdAt: "2026-11-29T00:00:00.000Z"
  },
  {
    id: "manifest-validation-hardening",
    title: "Harden challenge manifest validation",
    summary: "Reject malformed manifests consistently without accepting ambiguous values.",
    description: "Review the challenge manifest contract. Improve validation for numeric boundaries, duplicate identifiers, malformed nested values, and error messages. Keep validation deterministic and metadata-only.",
    language: "Python",
    difficulty: "advanced",
    category: "Hardening",
    estimatedMinutes: 60,
    tags: ["Python", "Validation", "Security", "Testing"],
    starterPath: "services/evaluator/src/patchforge_evaluator",
    cloneUrl: "https://github.com/toe-dot-tech/Roxto.git",
    instructions: [
      "Clone the repository and inspect the manifest contract and current tests.",
      "Identify invalid inputs that currently produce TypeError or inconsistent errors.",
      "Add focused tests before implementing the validation changes.",
      "Keep error messages stable enough for callers to diagnose invalid fields.",
      "Do not add execution of challenge code to the validator.",
      "Run pytest and submit a unified diff with a short design note."
    ],
    createdAt: "2026-11-29T00:00:00.000Z"
  },
  {
    id: "evaluation-provenance",
    title: "Add immutable evaluation provenance",
    summary: "Define and validate the metadata required to reproduce an evaluation.",
    description: "Evaluation results need enough provenance to explain exactly what was checked. Extend the typed contract with explicit fixture, verifier, challenge, and runner-image identity while keeping runner-image information optional until isolated execution exists.",
    language: "TypeScript",
    difficulty: "intermediate",
    category: "Feature",
    estimatedMinutes: 50,
    tags: ["TypeScript", "API Design", "Reliability"],
    starterPath: "packages/contracts/src",
    cloneUrl: "https://github.com/toe-dot-tech/Roxto.git",
    instructions: [
      "Clone the repository and inspect the existing contracts package.",
      "Define the smallest useful immutable provenance type.",
      "Keep optional runner metadata accurately optional.",
      "Add type-level examples or tests for valid and invalid contract shapes.",
      "Run npm install and npm run typecheck from packages/contracts.",
      "Submit a unified diff and explain the compatibility implications."
    ],
    createdAt: "2026-11-29T00:00:00.000Z"
  }
];
