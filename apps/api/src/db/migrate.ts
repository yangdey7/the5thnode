import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { pool } from ".";

async function migrate() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS "_drukcred_migrations" (
      "name" text PRIMARY KEY,
      "applied_at" timestamp with time zone DEFAULT now() NOT NULL
    )
  `);

  const migrationsDir = path.resolve("drizzle");
  const files = (await readdir(migrationsDir))
    .filter((file) => file.endsWith(".sql"))
    .sort((left, right) => left.localeCompare(right));

  for (const file of files) {
    const existing = await pool.query(
      'SELECT "name" FROM "_drukcred_migrations" WHERE "name" = $1 LIMIT 1',
      [file],
    );

    if ((existing.rowCount ?? 0) > 0) {
      continue;
    }

    const migrationSql = await readFile(path.join(migrationsDir, file), "utf8");
    await pool.query("BEGIN");

    try {
      await pool.query(migrationSql);
      await pool.query(
        'INSERT INTO "_drukcred_migrations" ("name") VALUES ($1)',
        [file],
      );
      await pool.query("COMMIT");
      console.log(`Applied migration ${file}`);
    } catch (error) {
      await pool.query("ROLLBACK");
      throw error;
    }
  }
}

migrate()
  .then(async () => {
    await pool.end();
    console.log("Migrations complete");
  })
  .catch(async (error) => {
    await pool.end();
    console.error(error);
    process.exit(1);
  });
