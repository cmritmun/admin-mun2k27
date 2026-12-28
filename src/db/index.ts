import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

declare global {
  var __munadminPgPool: Pool | undefined;
  var __munadminDrizzleDb: NodePgDatabase<typeof schema> | undefined;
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
    max: 10,
    idleTimeoutMillis: 60_000,
    connectionTimeoutMillis: 10_000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10_000,
  });

  attachDatabasePool(pool);
  globalThis.__munadminPgPool = pool;

  return pool;
}

export function getDb(): NodePgDatabase<typeof schema> {
  if (!globalThis.__munadminDrizzleDb) {
    globalThis.__munadminDrizzleDb = drizzle(getPool(), { schema });
  }
  return globalThis.__munadminDrizzleDb;
}
