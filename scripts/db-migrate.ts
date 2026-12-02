/** Applies pending schema migrations to data/burrito.duckdb (any write does this too). */
import { closeStore, latestSchemaVersion, query } from "../src/lib/store/db";

async function main() {
  await query("SELECT 1");
  await closeStore();
  console.log(`database at schema version ${latestSchemaVersion()}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
