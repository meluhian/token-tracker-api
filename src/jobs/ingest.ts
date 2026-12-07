/**
 * Ingest job: pull the public DefiLlama protocol list and snapshot it.
 *
 * Source: https://api.llama.fi/protocols (public, no key required).
 * Runs on a schedule from src/index.ts (node-cron, hourly by default)
 * and can also be run once with `npm run ingest`.
 *
 * Each run stores one snapshot row per protocol with a shared
 * `snapshot_at` timestamp, so the API can always serve the latest
 * complete snapshot and history is preserved for later analysis.
 */
import { insertSnapshot } from "../db";

const DEFILLAMA_PROTOCOLS_URL = "https://api.llama.fi/protocols";

interface DefiLlamaProtocol {
  slug: string;
  name: string;
  category?: string;
  tvl?: number;
  chains?: string[];
}

/** Pure transform, exported so tests can cover it without network. */
export function toSnapshotRows(
  protocols: DefiLlamaProtocol[]
): { slug: string; name: string; category: string | null; tvl: number; chains: string }[] {
  return protocols
    .filter((p) => p.slug && p.name && typeof p.tvl === "number")
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category ?? null,
      tvl: p.tvl as number,
      chains: JSON.stringify(p.chains ?? []),
    }));
}

export async function runIngest(fetchFn: typeof fetch = fetch): Promise<number> {
  const res = await fetchFn(DEFILLAMA_PROTOCOLS_URL, {
    headers: { "User-Agent": "token-tracker-api/0.1.0" },
  });
  if (!res.ok) {
    throw new Error(`DefiLlama request failed: ${res.status} ${res.statusText}`);
  }
  const rows = toSnapshotRows((await res.json()) as DefiLlamaProtocol[]);
  insertSnapshot(rows, new Date().toISOString());
  return rows.length;
}

const isMain =
  typeof require !== "undefined" &&
  typeof module !== "undefined" &&
  require.main === module;
if (isMain) {
  runIngest()
    .then((n) => {
      console.log(`Ingest complete: stored ${n} protocols.`);
      process.exit(0);
    })
    .catch((err) => {
      console.error("Ingest failed:", err instanceof Error ? err.message : err);
      process.exit(1);
    });
}
