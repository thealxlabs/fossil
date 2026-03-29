import { neon } from "@neondatabase/serverless";
import { Analysis, Narrative } from "./types";

function getDb() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL not set");
  return neon(connectionString);
}

export async function initDb() {
  const sql = getDb();
  await sql`
    CREATE TABLE IF NOT EXISTS analyses (
      id VARCHAR(12) PRIMARY KEY,
      repo_url TEXT NOT NULL,
      repo_owner TEXT NOT NULL,
      repo_name TEXT NOT NULL,
      narrative JSONB NOT NULL,
      repo_metadata JSONB NOT NULL DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS analyses_repo_url_idx ON analyses(repo_url)
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS analyses_created_at_idx ON analyses(created_at DESC)
  `;
}

export async function storeAnalysis(
  id: string,
  repoUrl: string,
  repoOwner: string,
  repoName: string,
  narrative: Narrative,
  repoMetadata: Analysis["repoMetadata"]
): Promise<void> {
  const sql = getDb();
  await sql`
    INSERT INTO analyses (id, repo_url, repo_owner, repo_name, narrative, repo_metadata)
    VALUES (${id}, ${repoUrl}, ${repoOwner}, ${repoName}, ${JSON.stringify(narrative)}, ${JSON.stringify(repoMetadata)})
    ON CONFLICT (id) DO UPDATE SET
      narrative = EXCLUDED.narrative,
      repo_metadata = EXCLUDED.repo_metadata
  `;
}

export async function getAnalysis(id: string): Promise<Analysis | null> {
  const sql = getDb();
  const rows = await sql`
    SELECT id, repo_url, repo_owner, repo_name, narrative, repo_metadata, created_at
    FROM analyses
    WHERE id = ${id}
    LIMIT 1
  `;
  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    id: row.id,
    repoUrl: row.repo_url,
    repoOwner: row.repo_owner,
    repoName: row.repo_name,
    narrative: row.narrative as Narrative,
    repoMetadata: row.repo_metadata,
    createdAt: row.created_at,
  };
}

export async function findAnalysisByRepo(repoUrl: string): Promise<Analysis | null> {
  const sql = getDb();
  // Normalize URL for lookup
  const normalized = repoUrl.replace(/\.git$/, "").replace(/\/$/, "").toLowerCase();
  const rows = await sql`
    SELECT id, repo_url, repo_owner, repo_name, narrative, repo_metadata, created_at
    FROM analyses
    WHERE LOWER(REPLACE(REPLACE(repo_url, '.git', ''), '/', '/')) = ${normalized}
    ORDER BY created_at DESC
    LIMIT 1
  `;
  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    id: row.id,
    repoUrl: row.repo_url,
    repoOwner: row.repo_owner,
    repoName: row.repo_name,
    narrative: row.narrative as Narrative,
    repoMetadata: row.repo_metadata,
    createdAt: row.created_at,
  };
}

export async function getRecentAnalyses(limit = 6): Promise<Omit<Analysis, "narrative">[]> {
  const sql = getDb();
  const rows = await sql`
    SELECT id, repo_url, repo_owner, repo_name, repo_metadata, created_at
    FROM analyses
    ORDER BY created_at DESC
    LIMIT ${limit}
  `;
  return rows.map((row) => ({
    id: row.id,
    repoUrl: row.repo_url,
    repoOwner: row.repo_owner,
    repoName: row.repo_name,
    repoMetadata: row.repo_metadata,
    createdAt: row.created_at,
    narrative: null as any,
  }));
}
