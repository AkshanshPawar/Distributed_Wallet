import { PrismaClient } from "../../../generated/prisma/client.js";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { ShardId } from "../types/shared-types.js";
import { DATABASE_SHARD1_URL, DATABASE_SHARD2_URL } from "../../config/env.js";

let shard1Client: PrismaClient | null = null;
let shard2Client: PrismaClient | null = null;

const adapter1 = new PrismaMariaDb(DATABASE_SHARD1_URL);

const adapter2 = new PrismaMariaDb(DATABASE_SHARD2_URL);

export function getShard1Client(): PrismaClient {
  if (!shard1Client) {
    shard1Client = new PrismaClient({
      adapter: adapter1,
    });
  }
  return shard1Client;
}

export function getShard2Client(): PrismaClient {
  if (!shard2Client) {
    shard2Client = new PrismaClient({
      adapter: adapter2,
    });
  }
  return shard2Client;
}

export function getPrismaClient(shardId: ShardId): PrismaClient {
  return shardId === ShardId.SHARD_1 ? getShard1Client() : getShard2Client();
}

export async function closePrismaClients(): Promise<void> {
  if (shard1Client) {
    await shard1Client.$disconnect();
    shard1Client = null;
  }

  if (shard2Client) {
    await shard2Client.$disconnect();
    shard2Client = null;
  }
}

export async function connectPrismaClients() {
  try {
    await Promise.all([
      getShard1Client().$connect(),
      getShard2Client().$connect(),
    ]);
    console.log("Both database shards connected successfully");
  } catch (error) {
    console.error("Database connection failed", error);
    throw error;
  }
}
