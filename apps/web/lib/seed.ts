import type { Challenge } from "./types";

export const seedChallenges: Challenge[] = [
  {
    id: "fractional-evaluation-scoring",
    title: "Make weighted scoring honor partial credit",
    summary: "Correct the evaluator so fractional check scores affect the final result.",
    description: "The evaluator accepts a score between zero and one for each check, but weighted aggregation must preserve that partial credit. Add edge-case coverage and keep required-check acceptance semantics explicit.",
    language: "Python",
    difficulty: "intermediate",
    category: "Bug fix",
    estimatedMinutes: 45,
    tags: ["Python", "Testing", "Algorithms", "Evaluation"],
    starterPath: "services/evaluator",
    cloneUrl: "https://github.com/toe-dot-tech/Roxto.git",
    instructions: [
      "Clone the repository and switch to the default branch.",
      "Open services/evaluator and install the test extra with pip install -e '.[test]'.",
      "Inspect scoring.py and the existing tests before changing behavior.",
      "Implement weighted partial credit without allowing failed required checks to pass.",
      "Add tests for fractional scores, invalid values, and required-check behavior.",
      "Run pytest and include the resulting unified diff in your submission."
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
