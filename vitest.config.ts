import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    setupFiles: ["./tests/setup.ts"],
    // Test files share one SQLite test database, so run them one at a
    // time; parallel workers race on the file and hit "database is locked".
    fileParallelism: false,
    env: {
      DB_PATH: "./data-test.sqlite",
    },
  },
});
