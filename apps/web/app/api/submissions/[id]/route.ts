import { NextResponse } from "next/server";
import db from "@/lib/db";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const row = db.prepare("SELECT * FROM submissions WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  if (!row) return NextResponse.json({ error: "Submission not found." }, { status: 404 });

  const evaluationRow = db.prepare(
    "SELECT result_json FROM evaluations WHERE submission_id = ? ORDER BY created_at DESC LIMIT 1"
  ).get(id) as { result_json: string } | undefined;

  return NextResponse.json({
    evaluation: evaluationRow ? JSON.parse(evaluationRow.result_json) : null,
    submission: {
      id: row.id,
      challengeId: row.challenge_id,
      author: row.author,
      title: row.title,
      patch: row.patch,
      status: row.status,
      checks: JSON.parse(String(row.checks_json)),
      createdAt: row.created_at
    },
    execution: {
      enabled: false,
      message: "Isolated source-code execution is not enabled in this milestone. These are patch-intake checks, not test-suite results."
    }
  });
}
