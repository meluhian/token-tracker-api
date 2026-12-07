import cron from "node-cron";
import { createApp } from "./app";
import { runIngest } from "./jobs/ingest";

const PORT = Number(process.env.PORT) || 3000;
const INGEST_CRON = process.env.INGEST_CRON || "0 * * * *"; // hourly

const app = createApp();

cron.schedule(INGEST_CRON, () => {
  runIngest()
    .then((n) => console.log(`[ingest] stored ${n} protocols`))
    .catch((err) =>
      console.error("[ingest] failed:", err instanceof Error ? err.message : err)
    );
});

app.listen(PORT, () => {
  console.log(`Token Tracker API listening on http://localhost:${PORT}`);
  console.log(`Swagger docs at http://localhost:${PORT}/docs`);
  console.log(`Ingest scheduled: ${INGEST_CRON}`);
});
