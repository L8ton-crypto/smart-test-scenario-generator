import { neon, neonConfig } from "@neondatabase/serverless";

neonConfig.fetchConnectionCache = true;

let inited = false;

function client() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }
  return neon(url);
}

export async function ensureDb() {
  if (inited) return;
  const sql = client();
  await sql`
    CREATE TABLE IF NOT EXISTS stsg_scenarios (
      id           TEXT PRIMARY KEY,
      name         TEXT NOT NULL,
      components   JSONB NOT NULL,
      output       JSONB NOT NULL,
      created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS stsg_scenarios_created_idx ON stsg_scenarios (created_at DESC)`;
  inited = true;
}

export function db() {
  return client();
}
