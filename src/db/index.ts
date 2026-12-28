import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

declare global {
  var __munadminPgPool: Pool | undefined;
}

function getPool(): Pool {
  if (globalThis.__munadminPgPool) {
    return globalThis.__munadminPgPool;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured");
  }

  const pool = new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });

  attachDatabasePool(pool);

  if (process.env.NODE_ENV !== "production") {
    globalThis.__munadminPgPool = pool;
  }

  return pool;
}

export function getDb() {
  return drizzle(getPool(), { schema });
}
