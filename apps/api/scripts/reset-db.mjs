// Empties the API database before the dashboard browser tests. Refuses anything but a *_test / *_e2e database.
import pg from "pg";

const url = process.env.DATABASE_URL ?? "";
if (!/\/[\w-]+_(test|e2e)(\?|$)/.test(url)) throw new Error("reset-db only runs against a *_test or *_e2e database");
const client = new pg.Client({ connectionString: url });
await client.connect();
await client.query("drop schema public cascade; create schema public;");
await client.end();
console.log("reset-db: empty schema ready");
