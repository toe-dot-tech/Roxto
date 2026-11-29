import { NextResponse } from "next/server";
import { z } from "zod";
import db from "@/lib/db";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const exists = db.prepare("SELECT id FROM challenges WHERE id = ?").get(id);
  if (!exists) return NextResponse.json({ error: "Challenge not found." }, { status: 404 });
  const comments = db.prepare(`
    SELECT id, challenge_id AS challengeId, author, body, created_at AS createdAt
    FROM comments WHERE challenge_id = ? ORDER BY created_at ASC LIMIT 100
  `).all(id);
  return NextResponse.json({ comments });
}

const commentSchema = z.object({
  author: z.string().trim().min(2).max(60).default("Guest engineer"),
  body: z.string().trim().min(2).max(4000)
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const exists = db.prepare("SELECT id FROM challenges WHERE id = ?").get(id);
  if (!exists) return NextResponse.json({ error: "Challenge not found." }, { status: 404 });

  let payload: unknown;
  try { payload = await request.json(); }
  catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
  const parsed = commentSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid comment." }, { status: 400 });
  }

  const createdAt = new Date().toISOString();
  const result = db.prepare("INSERT INTO comments (challenge_id, author, body, created_at) VALUES (?, ?, ?, ?)")
    .run(id, parsed.data.author, parsed.data.body, createdAt);
  return NextResponse.json({
    comment: { id: Number(result.lastInsertRowid), challengeId: id, ...parsed.data, createdAt }
  }, { status: 201 });
}
