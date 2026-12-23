import { PrismaClient, Prisma } from "../../../generated/prisma/client.js";

import { ShardId } from "../types/shared-types.js";

import { getPrismaClient } from "./prisma-client.js";

export class ConnectionManager {
  //get prisma client for specific shard
  // for the transactional operations

  getClient(shardId: ShardId): PrismaClient {
    return getPrismaClient(shardId);
  }

  async exceuteInTransaction<T>(
    shardId: ShardId,
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    const client = getPrismaClient(shardId);
    return await client.$transaction(fn, {
      isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
      maxWait: 10000,
      timeout: 15000,
    });
  }
}

export const connectionManager = new ConnectionManager();
