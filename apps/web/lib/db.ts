import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { seedChallenges } from "./seed";

const dataDirectory = process.env.PATCHFORGE_DATA_DIR ?? path.join(process.cwd(), "data");
mkdirSync(dataDirectory, { recursive: true });

const databasePath = process.env.PATCHFORGE_DB_PATH ?? path.join(dataDirectory, "patchforge.sqlite");
const globalForDb = globalThis as typeof globalThis & { patchforgeDb?: Database.Database };
const db = globalForDb.patchforgeDb ?? new Database(databasePath);

if (process.env.NODE_ENV !== "production") globalForDb.patchforgeDb = db;

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS challenges (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    summary TEXT NOT NULL,
    description TEXT NOT NULL,
    language TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    category TEXT NOT NULL,
    estimated_minutes INTEGER NOT NULL,
    tags_json TEXT NOT NULL,
    starter_path TEXT NOT NULL,
    clone_url TEXT NOT NULL,
    instructions_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS submissions (
    id TEXT PRIMARY KEY,
    challenge_id TEXT NOT NULL REFERENCES challenges(id),
    author TEXT NOT NULL,
    title TEXT NOT NULL,
    patch TEXT NOT NULL,
    status TEXT NOT NULL,
    checks_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    challenge_id TEXT NOT NULL REFERENCES challenges(id),
    author TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS evaluations (
    id TEXT PRIMARY KEY,
    submission_id TEXT NOT NULL REFERENCES submissions(id),
    challenge_id TEXT NOT NULL REFERENCES challenges(id),
    status TEXT NOT NULL,
    result_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_submissions_challenge ON submissions(challenge_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_evaluations_submission ON evaluations(submission_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_comments_challenge ON comments(challenge_id, created_at ASC);
`);

const insertChallenge = db.prepare(`
  INSERT OR IGNORE INTO challenges
  (id,title,summary,description,language,difficulty,category,estimated_minutes,tags_json,starter_path,clone_url,instructions_json,created_at)
  VALUES (@id,@title,@summary,@description,@language,@difficulty,@category,@estimatedMinutes,@tagsJson,@starterPath,@cloneUrl,@instructionsJson,@createdAt)
`);

const seed = db.transaction(() => {
  for (const challenge of seedChallenges) {
    insertChallenge.run({
      id: challenge.id,
      title: challenge.title,
      summary: challenge.summary,
      description: challenge.description,
      language: challenge.language,
      difficulty: challenge.difficulty,
      category: challenge.category,
      estimatedMinutes: challenge.estimatedMinutes,
      tagsJson: JSON.stringify(challenge.tags),
      starterPath: challenge.starterPath,
      cloneUrl: challenge.cloneUrl,
      instructionsJson: JSON.stringify(challenge.instructions),
      createdAt: challenge.createdAt
    });
  }
});
seed();

export default db;
