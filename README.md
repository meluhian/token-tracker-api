# Token Tracker API

A small TypeScript + Express API that tracks DeFi protocols by TVL and ranks
them by a simple implied launch value. I learned Node.js a few years ago and
I'm getting back into it — this is one of the projects I'm working through
to do that. I don't have professional experience in the field yet.

## What it does

- **`GET /health`** — service status + snapshot count.
- **`GET /protocols`** — protocols from the latest snapshot, ordered by TVL.
- **`GET /protocols/:slug`** — one protocol, e.g. `/protocols/aave`.
- **`GET /protocols/ranking`** — protocols ranked by **implied launch value**.
  Optional `?multiple=` query param overrides the default multiple.
- **Docs:** Swagger UI at `/docs`, raw spec at `/openapi.json`.

## The implied-value idea (honest version)

```
implied launch value = TVL × multiple
```

The multiple should be fitted on traded comparables: for protocols that
already have a token, `multiple = fully-diluted valuation / TVL`, averaged
across comps in the same category. This project ships with a single
documented **placeholder multiple of 2.5x** because fitting a real one needs
a curated comps dataset — that is a listed next step, not something to fake.

Caveats, also returned by the ranking endpoint:

- TVL is not revenue. A high-TVL protocol can still be worth little.
- Multiples vary wildly by category and market regime; one global number is
  a rough starting point, not a valuation.
- **Not investment advice. Do not trade on this ranking.**

## Data & storage

- **Ingest:** `src/jobs/ingest.ts` pulls the public DefiLlama list
  (`https://api.llama.fi/protocols`, no key needed) and stores one snapshot
  row per protocol. Runs hourly via `node-cron` (`INGEST_CRON` env, default
  `0 * * * *`), or once with `npm run ingest`.
- **SQLite (default):** Node's built-in `node:sqlite` module — no native
  add-on to compile, no server to run. Snapshots live in `data.sqlite`.
- **PostgreSQL (optional):** `src/db/postgres.ts` has the pool, schema and
  equivalent queries, and `docker-compose.yml` runs a Postgres 16 service.
  Set `DB_DRIVER=postgres` + `DATABASE_URL` to use it. Wiring the driver
  switch into the routes is a listed next step.
- **No network?** The API seeds itself with 6 labelled sample protocols
  (Lido, Aave, Uniswap, Maker, EigenLayer, Pendle) so it works offline and
  tests never need the network. Sample TVLs are rough figures, not live data.

## Run it

```bash
npm install
npm run dev        # tsx watch, http://localhost:3000
npm run ingest     # one DefiLlama snapshot now
npm test           # Vitest
npm run build && npm start
```

Docker:

```bash
docker compose up --build   # API on :3000, Postgres on :5432
```

## What I went back over in Node / TypeScript

- Strict TypeScript with Express 4: typed routers, request/response, and
  why `strict: true` catches real bugs (the `/:slug` vs `/ranking` route
  ordering, for example).
- Node's built-in `node:sqlite` (`DatabaseSync`) — transactions, prepared
  statements, and keeping the DB layer behind small functions so the store
  can change without touching routes.
- Testing HTTP with Vitest + Supertest, including per-file fresh databases
  via a setup file and `DB_PATH` env.
- `node-cron` scheduling, `fetch` against a public API with error handling,
  and separating a pure transform (`toSnapshotRows`) so it can be unit-tested
  without network.
- OpenAPI by hand (inline spec + `swagger-ui-express`) and a GitHub Actions
  CI workflow that installs, builds and tests on every push.

## What I'd do next

1. Fit a real multiple per category from traded comps (FDV/TVL dataset).
2. Wire `DB_DRIVER=postgres` into the routes so the Postgres path is live,
   not just documented.
3. Add a `/protocols/:slug/history` endpoint serving snapshot history.
4. Add a `?category=` filter on `GET /protocols` and pagination.
5. Cache DefiLlama responses and add retry/backoff to the ingest job.

## License

MIT — see [LICENSE](LICENSE).
