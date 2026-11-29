import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import db from "@/lib/db";

export const runtime = "nodejs";
export const maxDuration = 45;

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const submission = db.prepare(
    "SELECT id, challenge_id, patch FROM submissions WHERE id = ?"
  ).get(id) as { id: string; challenge_id: string; patch: string } | undefined;

  if (!submission) {
    return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  }

  const runnerUrl = process.env.PATCHFORGE_RUNNER_URL;
  const runnerToken = process.env.PATCHFORGE_RUNNER_TOKEN;
  if (!runnerUrl || !runnerToken) {
    return NextResponse.json({
      error: "The isolated runner is not configured. Patch intake remains available."
    }, { status: 503 });
  }

  let runnerResponse: Response;
  try {
    runnerResponse = await fetch(`${runnerUrl.replace(/\/$/, "")}/v1/evaluations`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${runnerToken}`
      },
      body: JSON.stringify({
        challengeId: submission.challenge_id,
        patch: submission.patch
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(35_000)
    });
  } catch {
    return NextResponse.json({
      error: "The isolated runner could not be reached or exceeded its time budget."
    }, { status: 502 });
  }

  const payload = await runnerResponse.json().catch(() => ({})) as {
    evaluation?: Record<string, unknown>;
    error?: string;
  };
  if (!runnerResponse.ok || !payload.evaluation) {
    return NextResponse.json({
      error: payload.error ?? "The isolated runner rejected this evaluation request."
    }, { status: runnerResponse.status === 429 ? 429 : runnerResponse.status === 400 ? 400 : 502 });
  }

  const evaluation = payload.evaluation;
  const evaluationId = randomUUID();
  const createdAt = new Date().toISOString();
  const status = typeof evaluation.status === "string" ? evaluation.status : "error";
  const record = { id: evaluationId, submissionId: id, challengeId: submission.challenge_id, status, ...evaluation, createdAt };

  db.prepare(`
    INSERT INTO evaluations (id, submission_id, challenge_id, status, result_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(evaluationId, id, submission.challenge_id, status, JSON.stringify(record), createdAt);

  return NextResponse.json({ evaluation: record }, { status: 201 });
}
