import fs from "node:fs";

// Fresh database for every test file (each file runs in its own worker).
try {
  fs.unlinkSync("./data-test.sqlite");
} catch {
  // No previous test DB — nothing to clean up.
}
