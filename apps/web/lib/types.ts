export type Difficulty = "beginner" | "intermediate" | "advanced" | "expert";
export type IntakeStatus = "passed" | "failed";

export interface Challenge {
  id: string;
  title: string;
  summary: string;
  description: string;
  language: string;
  difficulty: Difficulty;
  category: string;
  estimatedMinutes: number;
  tags: string[];
  starterPath: string;
  cloneUrl: string;
  instructions: string[];
  createdAt: string;
}

export interface DiscussionComment {
  id: number;
  challengeId: string;
  author: string;
  body: string;
  createdAt: string;
}

export interface IntakeCheck {
  id: string;
  label: string;
  status: IntakeStatus;
  detail: string;
}

export interface Submission {
  id: string;
  challengeId: string;
  author: string;
  title: string;
  patch: string;
  status: "ready_for_review" | "needs_changes";
  checks: IntakeCheck[];
  createdAt: string;
}
