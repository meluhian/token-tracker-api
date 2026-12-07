export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "Token Tracker API",
    version: "0.1.0",
    description:
      "Tracks DeFi protocols by TVL (DefiLlama) and ranks them by a simple implied launch value (TVL x multiple). I'm getting back into Node.js/TypeScript after a few years away; the ranking multiple is a placeholder I haven't fitted yet, not a valuation.",
  },
  servers: [{ url: "http://localhost:3000", description: "Local dev" }],
  paths: {
    "/health": {
      get: {
        summary: "Service health",
        responses: {
          "200": {
            description: "Service is up",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    status: { type: "string", example: "ok" },
                    snapshots: { type: "integer", example: 6 },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/protocols": {
      get: {
        summary: "List protocols from the latest snapshot, by TVL desc",
        responses: {
          "200": {
            description: "Protocol list",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    count: { type: "integer" },
                    data: { type: "array", items: { $ref: "#/components/schemas/Protocol" } },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/protocols/{slug}": {
      get: {
        summary: "One protocol by slug",
        parameters: [
          { name: "slug", in: "path", required: true, schema: { type: "string" }, example: "aave" },
        ],
        responses: {
          "200": { description: "Protocol found" },
          "404": { description: "No protocol with that slug" },
        },
      },
    },
    "/protocols/ranking": {
      get: {
        summary: "Protocols ranked by implied launch value (TVL x multiple)",
        parameters: [
          {
            name: "multiple",
            in: "query",
            required: false,
            schema: { type: "number", default: 2.5 },
            description: "Override the TVL multiple. Default 2.5 (placeholder — see README).",
          },
        ],
        responses: {
          "200": {
            description: "Ranked list with caveats",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    count: { type: "integer" },
                    multiple: { type: "number" },
                    caveats: { type: "array", items: { type: "string" } },
                    data: { type: "array", items: { $ref: "#/components/schemas/RankedProtocol" } },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      Protocol: {
        type: "object",
        properties: {
          slug: { type: "string", example: "aave" },
          name: { type: "string", example: "Aave" },
          category: { type: "string", nullable: true, example: "Lending" },
          tvl: { type: "number", example: 21000000000 },
          chains: { type: "string", example: '["Ethereum","Arbitrum"]' },
          snapshot_at: { type: "string", format: "date-time" },
        },
      },
      RankedProtocol: {
        type: "object",
        properties: {
          slug: { type: "string" },
          name: { type: "string" },
          category: { type: "string", nullable: true },
          tvl: { type: "number" },
          impliedValue: { type: "number" },
          multiple: { type: "number" },
        },
      },
    },
  },
} as const;
