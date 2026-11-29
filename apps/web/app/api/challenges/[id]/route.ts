import { NextResponse } from "next/server";
import db from "@/lib/db";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const row = db.prepare("SELECT * FROM challenges WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  if (!row) return NextResponse.json({ error: "Challenge not found." }, { status: 404 });

  const submissions = db.prepare(`
    SELECT id, author, title, status, checks_json, created_at
    FROM submissions WHERE challenge_id = ? ORDER BY created_at DESC LIMIT 20
  `).all(id) as Record<string, unknown>[];

  return NextResponse.json({
    challenge: {
      id: row.id, title: row.title, summary: row.summary, description: row.description,
      language: row.language, difficulty: row.difficulty, category: row.category,
      estimatedMinutes: row.estimated_minutes, tags: JSON.parse(String(row.tags_json)),
      starterPath: row.starter_path, cloneUrl: row.clone_url,
      instructions: JSON.parse(String(row.instructions_json)), createdAt: row.created_at
    },
    submissions: submissions.map((item) => ({
      id: item.id, author: item.author, title: item.title, status: item.status,
      checks: JSON.parse(String(item.checks_json)), createdAt: item.created_at
    }))
  });
}
