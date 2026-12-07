import { describe, expect, it } from "vitest";
import { impliedValue, rankProtocols } from "../src/lib/ranking";
import { toSnapshotRows } from "../src/jobs/ingest";

describe("impliedValue", () => {
  it("multiplies TVL by the multiple", () => {
    expect(impliedValue(1_000_000, 2.5)).toBe(2_500_000);
  });

  it("returns 0 for negative or non-finite TVL", () => {
    expect(impliedValue(-5)).toBe(0);
    expect(impliedValue(NaN)).toBe(0);
  });
});

describe("rankProtocols", () => {
  it("sorts by implied value desc", () => {
    const ranked = rankProtocols([
      { slug: "small", name: "Small", category: null, tvl: 100 },
      { slug: "big", name: "Big", category: "Lending", tvl: 10_000 },
    ]);
    expect(ranked[0].slug).toBe("big");
    expect(ranked[1].impliedValue).toBe(250);
  });
});

describe("toSnapshotRows (DefiLlama transform)", () => {
  it("keeps valid protocols and drops incomplete ones", () => {
    const rows = toSnapshotRows([
      { slug: "aave", name: "Aave", category: "Lending", tvl: 100, chains: ["Ethereum"] },
      { slug: "broken", name: "Broken" },
      { slug: "", name: "NoSlug", tvl: 5 },
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0].chains).toBe('["Ethereum"]');
    expect(rows[0].category).toBe("Lending");
  });

  it("defaults missing category/chains", () => {
    const rows = toSnapshotRows([{ slug: "x", name: "X", tvl: 1 }]);
    expect(rows[0].category).toBeNull();
    expect(rows[0].chains).toBe("[]");
  });
});
