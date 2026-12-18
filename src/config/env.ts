import "dotenv/config";

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

export const PORT = Number(process.env.PORT ?? 3001);
export const DATABASE_SHARD1_URL = required("DATABASE_URL_SHARD1");
export const DATABASE_SHARD2_URL = required("DATABASE_URL_SHARD2");