import "dotenv/config";

export const PORT = 3001;
export const DATABASE_SHARD1_URL = process.env.DATABASE_SHARD1_URL || "";
export const DATABASE_SHARD2_URL = process.env.DATABASE_SHARD2_URL || "";