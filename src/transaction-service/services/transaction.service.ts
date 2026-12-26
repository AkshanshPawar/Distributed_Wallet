import { TransactionRepository } from "../../shared/repositories/transaction.repository.js";
import { Prisma } from "../../../generated/prisma/client.js";
import {
  connectionManager,
} from "../../shared/database/connection-manager.js";
import { ShardResolver } from "../../shared/database/shard-resolver.js";
import {
  TransactionStatus,
  Transaction,
  ShardId,
} from "../../shared/types/shared-types.js";

export class TransactionService {
  private transactionRepository: TransactionRepository;
  constructor() {
    this.transactionRepository = new TransactionRepository();
  }
  //Create Transaction
  async createTransaction(
    fromUser: bigint,
    toUser: bigint,
    amount: bigint,
    idempotencyKey: string,
  ): Promise<{ transaction: Transaction; created: boolean }> {
    const shardId = ShardResolver.getUserShardId(fromUser);

    try {
      return await connectionManager.exceuteInTransaction(
        shardId,
        async (tx) => {
          const existing =
            await this.transactionRepository.findByIdempotencyKey(
              idempotencyKey,
              tx,
            );
          if (existing) {
            return { transaction: existing, created: false };
          }
          const transaction = await this.transactionRepository.create(
            fromUser,
            toUser,
            amount,
            idempotencyKey,
            tx,
          );
          return { transaction, created: true };
        },
      );
    } catch (error) {
      if (
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        error.code !== "P2002"
      ) {
        throw error;
      }

      const existing = await this.getTransactionByIdempotencyKey(
        idempotencyKey,
        fromUser,
      );
      if (!existing) {
        throw error;
      }
      return { transaction: existing, created: false };
    }
  }
  //Update Transaction

  async updateStatus(
    transactionId: bigint,
    status: TransactionStatus,
    fromUser: bigint,
  ): Promise<Transaction> {
    const shardId = ShardResolver.getUserShardId(fromUser);
    return await connectionManager.exceuteInTransaction(shardId, async (tx) => {
      const checkTransaction = await this.transactionRepository.findById(
        transactionId,
        tx,
      );
      if (!checkTransaction) {
        throw new Error("Transaction not found");
      }
      const updateStatus = await this.transactionRepository.updateStatus(
        transactionId,
        status,
        tx,
      );
      if (!updateStatus) {
        throw new Error("Failed to update the status");
      }
      return updateStatus;
    });
  }

  async updateStatusInTransaction(
    transactionId: bigint,
    status: TransactionStatus,
    tx: Prisma.TransactionClient,
  ): Promise<Transaction> {
    const existing = await this.transactionRepository.findById(
      transactionId,
      tx,
    );
    if (!existing) {
      throw new Error("Transaction not found");
    }

    const updated = await this.transactionRepository.updateStatus(
      transactionId,
      status,
      tx,
    );
    if (!updated) {
      throw new Error("Failed to update the status");
    }

    return updated;
  }

  //Get History
  async getHistory(userId: bigint): Promise<Transaction[]> {
    const client1 = connectionManager.getClient(ShardId.SHARD_1);
    const client2 = connectionManager.getClient(ShardId.SHARD_2);
    return await this.transactionRepository.getHistory(
      userId,
      client1,
      client2,
    );
  }
  //gettransactionbyidempotencykey
  async getTransactionByIdempotencyKey(
    idempotencyKey: string,
    fromUser: bigint,
  ): Promise<Transaction | null> {
    const shardId = ShardResolver.getUserShardId(fromUser);
    const client = connectionManager.getClient(shardId);
    return await this.transactionRepository.findByIdempotencyKey(
      idempotencyKey,
      client,
    );
  }
}
