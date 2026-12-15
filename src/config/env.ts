import "dotenv/config";

export const PORT = 3001;
export const DATABASE_SHARD1_URL = process.env.DATABASE_URL_SHARD1 || "";
export const DATABASE_SHARD2_URL = process.env.DATABASE_URL_SHARD2 || "";