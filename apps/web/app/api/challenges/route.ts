import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const query = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 100);
  const language = request.nextUrl.searchParams.get("language");
  const difficulty = request.nextUrl.searchParams.get("difficulty");

  const rows = db.prepare(`
    SELECT c.*,
      (SELECT COUNT(*) FROM submissions s WHERE s.challenge_id = c.id) AS submission_count
    FROM challenges c
    WHERE (@query = '' OR lower(c.title || ' ' || c.summary || ' ' || c.language || ' ' || c.tags_json) LIKE '%' || lower(@query) || '%')
      AND (@language = '' OR c.language = @language)
      AND (@difficulty = '' OR c.difficulty = @difficulty)
    ORDER BY c.created_at DESC, c.title ASC
  `).all({ query, language: language ?? "", difficulty: difficulty ?? "" }) as Record<string, unknown>[];

  return NextResponse.json({
    challenges: rows.map((row) => ({
      id: row.id,
      title: row.title,
      summary: row.summary,
      description: row.description,
      language: row.language,
      difficulty: row.difficulty,
      category: row.category,
      estimatedMinutes: row.estimated_minutes,
      tags: JSON.parse(String(row.tags_json)),
      starterPath: row.starter_path,
      cloneUrl: row.clone_url,
      instructions: JSON.parse(String(row.instructions_json)),
      createdAt: row.created_at,
      submissionCount: row.submission_count
    }))
  });
}
