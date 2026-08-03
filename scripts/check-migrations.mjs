import { readdir } from "node:fs/promises";

const directory = new URL("../supabase/migrations/", import.meta.url);
const files = (await readdir(directory))
  .filter((file) => file.endsWith(".sql"))
  .sort();

if (files.length === 0) throw new Error("No Supabase migrations found.");

const prefixes = files.map((file) => file.split("_")[0]);
if (new Set(prefixes).size !== prefixes.length) {
  throw new Error("Migration timestamp prefixes must be unique.");
}

if (files[0] !== "20260722204643_create_entries_table.sql") {
  throw new Error("The fetched production migration history is incomplete.");
}

if (!files.includes("202607240001_initial_schema.sql")) {
  throw new Error("The consolidated foundational schema migration is missing.");
}

console.log(`Verified ${files.length} ordered Supabase migrations.`);
