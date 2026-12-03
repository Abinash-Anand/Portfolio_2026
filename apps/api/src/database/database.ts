import { DataSource } from "typeorm";
import { Initial1764720000000 } from "./migrations/0001-initial.ts";

// TypeORM provides the connection pool, transactions and the migration runner. Queries are explicit SQL with bound
// parameters; content shapes are validated by the site's own contracts, so no ORM entities duplicate them.
export function createDataSource(databaseUrl: string): DataSource {
  return new DataSource({ type: "postgres", url: databaseUrl, migrations: [Initial1764720000000], migrationsTableName: "schema_migrations", extra: { max: 5 } });
}

/** Runs pending migrations under an advisory lock so two starting instances never migrate concurrently. */
export async function migrate(dataSource: DataSource): Promise<void> {
  await dataSource.query("select pg_advisory_lock(727274)");
  try {
    await dataSource.runMigrations({ transaction: "each" });
  } finally {
    await dataSource.query("select pg_advisory_unlock(727274)");
  }
}
