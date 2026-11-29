import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import db from "@/lib/db";
import { inspectPatch } from "@/lib/patch";

export const runtime = "nodejs";

const submissionSchema = z.object({
  author: z.string().trim().min(2).max(60).default("Guest engineer"),
  title: z.string().trim().min(4).max(120),
  patch: z.string().min(1).max(65536)
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const challenge = db.prepare("SELECT id FROM challenges WHERE id = ?").get(id);
  if (!challenge) return NextResponse.json({ error: "Challenge not found." }, { status: 404 });

  let payload: unknown;
  try { payload = await request.json(); }
  catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }

  const parsed = submissionSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid submission." }, { status: 400 });
  }

  const checks = inspectPatch(parsed.data.patch);
  const status = checks.every((check) => check.status === "passed") ? "ready_for_review" : "needs_changes";
  const submission = {
    id: randomUUID(),
    challengeId: id,
    author: parsed.data.author,
    title: parsed.data.title,
    patch: parsed.data.patch,
    status,
    checks,
    createdAt: new Date().toISOString()
  };

  db.prepare(`
    INSERT INTO submissions (id, challenge_id, author, title, patch, status, checks_json, created_at)
    VALUES (@id,@challengeId,@author,@title,@patch,@status,@checksJson,@createdAt)
  `).run({ ...submission, checksJson: JSON.stringify(checks) });

  return NextResponse.json({
    submission: { ...submission },
    notice: "Patch intake checks completed. Candidate code has not been executed."
  }, { status: 201 });
}
