/**
 * PostgreSQL path (documented, optional).
 *
 * The SQLite store in `src/db/index.ts` is the default. If you want
 * Postgres (e.g. in production via docker-compose), set:
 *
 *   DB_DRIVER=postgres
 *   DATABASE_URL=postgres://tracker:tracker@localhost:5432/tracker
 *
 * Then run the schema below once (it mirrors the SQLite table):
 *
 *   CREATE TABLE IF NOT EXISTS protocol_snapshots (
 *     id SERIAL PRIMARY KEY,
 *     slug TEXT NOT NULL,
 *     name TEXT NOT NULL,
 *     category TEXT,
 *     tvl DOUBLE PRECISION NOT NULL,
 *     chains TEXT NOT NULL DEFAULT '[]',
 *     snapshot_at TIMESTAMPTZ NOT NULL
 *   );
 *   CREATE INDEX IF NOT EXISTS idx_snapshots_slug_time
 *     ON protocol_snapshots (slug, snapshot_at DESC);
 *
 * The queries in this module are the Postgres equivalents of the SQLite
 * ones. Wiring `DB_DRIVER=postgres` into the routes is a listed next step
 * in the README — the pool and queries below are ready, the switch itself
 * is intentionally left as a small follow-up so the default path stays
 * dependency-free for local dev and CI.
 */
import { Pool } from "pg";

export const pgPool = new Pool({
  connectionString:
    process.env.DATABASE_URL ||
    "postgres://tracker:tracker@localhost:5432/tracker",
  max: 5,
});

export async function pgLatestSnapshotAt(): Promise<string | null> {
  const { rows } = await pgPool.query(
    "SELECT MAX(snapshot_at) AS t FROM protocol_snapshots"
  );
  return rows[0]?.t ? new Date(rows[0].t).toISOString() : null;
}

export async function pgListProtocols() {
  const at = await pgLatestSnapshotAt();
  if (!at) return [];
  const { rows } = await pgPool.query(
    `SELECT slug, name, category, tvl, chains, snapshot_at
     FROM protocol_snapshots WHERE snapshot_at = $1 ORDER BY tvl DESC`,
    [at]
  );
  return rows;
}

export async function pgInsertSnapshot(
  rows: { slug: string; name: string; category: string | null; tvl: number; chains: string }[],
  snapshotAt: string
): Promise<void> {
  const client = await pgPool.connect();
  try {
    await client.query("BEGIN");
    for (const r of rows) {
      await client.query(
        `INSERT INTO protocol_snapshots (slug, name, category, tvl, chains, snapshot_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [r.slug, r.name, r.category, r.tvl, r.chains, snapshotAt]
      );
    }
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
