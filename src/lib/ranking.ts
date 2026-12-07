/**
 * Implied launch value — a simple, honest heuristic.
 *
 *   impliedValue = TVL * multiple
 *
 * The multiple is fitted on traded comparables: for protocols that already
 * have a token, multiple = fully-diluted valuation / TVL, averaged across
 * comps in the same category. This project ships with a single documented
 * placeholder multiple (2.5x) because fitting a real multiple needs a
 * curated comps dataset — that is a listed next step, not something to
 * fake here.
 *
 * Caveats (also shown in the API response):
 * - TVL is not revenue. A high-TVL protocol can still be worth little.
 * - The multiple varies wildly by category and market regime; one global
 *   number is a rough starting point, not a valuation.
 * - Nothing here is investment advice. Do not trade on it.
 */
export const DEFAULT_MULTIPLE = 2.5;

export interface RankedProtocol {
  slug: string;
  name: string;
  category: string | null;
  tvl: number;
  impliedValue: number;
  multiple: number;
}

export function impliedValue(tvl: number, multiple = DEFAULT_MULTIPLE): number {
  if (!Number.isFinite(tvl) || tvl < 0) return 0;
  return tvl * multiple;
}

export function rankProtocols(
  protocols: { slug: string; name: string; category: string | null; tvl: number }[],
  multiple = DEFAULT_MULTIPLE
): RankedProtocol[] {
  return protocols
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      tvl: p.tvl,
      impliedValue: impliedValue(p.tvl, multiple),
      multiple,
    }))
    .sort((a, b) => b.impliedValue - a.impliedValue);
}

export const RANKING_CAVEATS = [
  "Implied value = TVL x multiple. The multiple (2.5x) is a placeholder fitted on no real comps dataset yet — see README.",
  "TVL is not revenue; a high-TVL protocol can still be worth little.",
  "Multiples vary by category and market regime; one global number is a rough starting point.",
  "Not investment advice. Do not trade on this ranking.",
];
