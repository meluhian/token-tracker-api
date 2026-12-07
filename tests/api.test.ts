import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";

const app = createApp();

describe("GET /health", () => {
  it("returns ok and a snapshot count", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.snapshots).toBeGreaterThan(0);
  });
});

describe("GET /protocols", () => {
  it("lists seeded protocols ordered by TVL desc", async () => {
    const res = await request(app).get("/protocols");
    expect(res.status).toBe(200);
    expect(res.body.count).toBeGreaterThan(0);
    const tvls = res.body.data.map((p: { tvl: number }) => p.tvl);
    expect(tvls).toEqual([...tvls].sort((a, b) => b - a));
    expect(res.body.data[0]).toHaveProperty("slug");
    expect(res.body.data[0]).toHaveProperty("snapshot_at");
  });
});

describe("GET /protocols/:slug", () => {
  it("returns a known protocol", async () => {
    const res = await request(app).get("/protocols/aave");
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe("Aave");
    expect(res.body.data.category).toBe("Lending");
  });

  it("404s for an unknown slug", async () => {
    const res = await request(app).get("/protocols/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/does-not-exist/);
  });
});

describe("GET /protocols/ranking", () => {
  it("ranks by implied value (TVL x multiple) with caveats", async () => {
    const res = await request(app).get("/protocols/ranking");
    expect(res.status).toBe(200);
    expect(res.body.multiple).toBe(2.5);
    expect(res.body.caveats.length).toBeGreaterThan(0);
    const values = res.body.data.map((p: { impliedValue: number }) => p.impliedValue);
    expect(values).toEqual([...values].sort((a, b) => b - a));
    // Top protocol's implied value equals its TVL x 2.5
    expect(res.body.data[0].impliedValue).toBeCloseTo(res.body.data[0].tvl * 2.5);
  });

  it("accepts a custom multiple via query param", async () => {
    const res = await request(app).get("/protocols/ranking?multiple=4");
    expect(res.status).toBe(200);
    expect(res.body.multiple).toBe(4);
    expect(res.body.data[0].impliedValue).toBeCloseTo(res.body.data[0].tvl * 4);
  });

  it("ignores an invalid multiple and falls back to the default", async () => {
    const res = await request(app).get("/protocols/ranking?multiple=banana");
    expect(res.status).toBe(200);
    expect(res.body.multiple).toBe(2.5);
  });
});

describe("docs", () => {
  it("serves the OpenAPI JSON", async () => {
    const res = await request(app).get("/openapi.json");
    expect(res.status).toBe(200);
    expect(res.body.openapi).toMatch(/^3\./);
    expect(res.body.paths["/protocols/ranking"]).toBeDefined();
  });

  it("serves the Swagger UI page", async () => {
    const res = await request(app).get("/docs/");
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/swagger/i);
  });

  it("404s on unknown routes", async () => {
    const res = await request(app).get("/nope");
    expect(res.status).toBe(404);
  });
});
