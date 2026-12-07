/**
 * SQLite storage (default, zero-config).
 *
 * Uses Node's built-in `node:sqlite` module (Node >= 22.5), so there is no
 * native add-on to compile. Snapshots are one row per protocol per ingest
 * run; the API always reads the latest snapshot.
 *
 * PostgreSQL path: see `src/db/postgres.ts`. When `DATABASE_URL` is set and
 * `DB_DRIVER=postgres`, the app uses Postgres instead. SQLite stays the
 * default so `npm test` and local dev never need a live database server.
 */
import { createRequire } from "node:module";
import path from "node:path";

// node:sqlite is a Node builtin, but Vite's resolver (used by Vitest)
// doesn't recognise it as one yet, so load it via require with a
// computed specifier that static analysis can't rewrite.
const nodeRequire = createRequire(path.join(process.cwd(), "package.json"));
const { DatabaseSync } = nodeRequire(`node:${"sqlite"}`) as typeof import("node:sqlite");

export interface ProtocolRow {
  slug: string;
  name: string;
  category: string | null;
  tvl: number;
  chains: string;
  snapshot_at: string;
}

const dbPath = process.env.DB_PATH || path.join(process.cwd(), "data.sqlite");

export const db = new DatabaseSync(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS protocol_snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL,
    name TEXT NOT NULL,
    category TEXT,
    tvl REAL NOT NULL,
    chains TEXT NOT NULL DEFAULT '[]',
    snapshot_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_snapshots_slug_time
    ON protocol_snapshots (slug, snapshot_at DESC);
`);

export function latestSnapshotAt(): string | null {
  const row = db
    .prepare("SELECT MAX(snapshot_at) AS t FROM protocol_snapshots")
    .get() as { t: string | null };
  return row.t;
}

/** Latest row per protocol, newest snapshot first. */
export function listProtocols(): ProtocolRow[] {
  const at = latestSnapshotAt();
  if (!at) return [];
  return db
    .prepare(
      `SELECT slug, name, category, tvl, chains, snapshot_at
       FROM protocol_snapshots WHERE snapshot_at = ?
       ORDER BY tvl DESC`
    )
    .all(at) as unknown as ProtocolRow[];
}

export function getProtocol(slug: string): ProtocolRow | null {
  const at = latestSnapshotAt();
  if (!at) return null;
  const row = db
    .prepare(
      `SELECT slug, name, category, tvl, chains, snapshot_at
       FROM protocol_snapshots WHERE snapshot_at = ? AND slug = ?`
    )
    .get(at, slug) as ProtocolRow | undefined;
  return row ?? null;
}

export function insertSnapshot(
  rows: Omit<ProtocolRow, "snapshot_at">[],
  snapshotAt: string
): void {
  const stmt = db.prepare(
    `INSERT INTO protocol_snapshots (slug, name, category, tvl, chains, snapshot_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  db.exec("BEGIN");
  try {
    for (const r of rows) {
      stmt.run(r.slug, r.name, r.category, r.tvl, r.chains, snapshotAt);
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function countSnapshots(): number {
  const row = db
    .prepare("SELECT COUNT(*) AS n FROM protocol_snapshots")
    .get() as { n: number };
  return row.n;
}

/**
 * Small built-in seed so the API and tests work with no network and no
 * ingest run yet. Clearly labelled sample data — see README.
 */
export const SEED_PROTOCOLS: Omit<ProtocolRow, "snapshot_at">[] = [
  { slug: "lido", name: "Lido", category: "Liquid Staking", tvl: 34_000_000_000, chains: JSON.stringify(["Ethereum"]) },
  { slug: "aave", name: "Aave", category: "Lending", tvl: 21_000_000_000, chains: JSON.stringify(["Ethereum", "Arbitrum"]) },
  { slug: "uniswap", name: "Uniswap", category: "Dexes", tvl: 5_800_000_000, chains: JSON.stringify(["Ethereum", "Polygon", "Arbitrum"]) },
  { slug: "maker", name: "Maker", category: "CDP", tvl: 5_100_000_000, chains: JSON.stringify(["Ethereum"]) },
  { slug: "eigenlayer", name: "EigenLayer", category: "Restaking", tvl: 14_500_000_000, chains: JSON.stringify(["Ethereum"]) },
  { slug: "pendle", name: "Pendle", category: "Yield", tvl: 3_200_000_000, chains: JSON.stringify(["Ethereum", "Arbitrum"]) },
];

export function ensureSeeded(): void {
  if (countSnapshots() === 0) {
    insertSnapshot(SEED_PROTOCOLS, new Date().toISOString());
  }
}
