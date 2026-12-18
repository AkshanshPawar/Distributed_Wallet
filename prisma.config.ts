import "dotenv/config";
import { defineConfig } from "prisma/config";

const shard = process.env.PRISMA_SHARD;
if (shard !== "1" && shard !== "2") {
  throw new Error("Set PRISMA_SHARD=1 or 2");
}
const url = process.env[`DATABASE_URL_SHARD${shard}`];
if (!url) throw new Error(`Missing DATABASE_URL_SHARD${shard}`);

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url },
});