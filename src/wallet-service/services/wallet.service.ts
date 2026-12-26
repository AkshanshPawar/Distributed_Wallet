import { WalletRepository } from "../../shared/repositories/wallet.repository.js";
import { LedgerRepository } from "../../shared/repositories/ledger.reposiory.js";
import {
  Wallet,
  LedgerType,
  TransactionStatus,
  Transaction,
} from "../../shared/types/shared-types.js";
import { connectionManager } from "../../shared/database/connection-manager.js";
import { ShardResolver } from "../../shared/database/shard-resolver.js";
import { badRequest, conflict, notFound } from "../../utils/api-error.js";
import { TransactionRepository } from "../../shared/repositories/transaction.repository.js";
import {
  Prisma,
  TransactionType,
} from "../../../generated/prisma/client.js";

export class WalletService {
  private walletRepository: WalletRepository;
  private ledgerRepository: LedgerRepository;
  private transactionRepository: TransactionRepository;
  constructor() {
    this.walletRepository = new WalletRepository();
    this.ledgerRepository = new LedgerRepository();
    this.transactionRepository = new TransactionRepository();
  }

  /*
       Create Wallet for a user
       1. First check which shard the user belongs to
       2. create transaction in the shard
       3. check if wallet already exists for the user, if yes return the wallet
       4. if wallet does not exist, create a new wallet for the user
       5. return the wallet
    */

  async createWallet(userId: bigint): Promise<Wallet> {
    const shardId = ShardResolver.getUserShardId(userId);

    return await connectionManager.exceuteInTransaction(shardId, async (tx) => {
      const existingWallet = await this.walletRepository.findByUserId(
        userId,
        tx,
      );
      if (existingWallet) {
        throw conflict("Wallet already exists");
      }
      return await this.walletRepository.create(userId, tx);
    });
  }

  async processDeposit(
    userId: bigint,
    amount: bigint,
    idempotencyKey: string,
    tx: Prisma.TransactionClient,
  ): Promise<Wallet> {
    const existing = await this.transactionRepository.findByIdempotencyKey(
      idempotencyKey,
      tx,
    );

    if (existing) {
      const isSameDeposit =
        existing.from_user === null &&
        existing.to_user === userId &&
        existing.amount === amount &&
        existing.type === TransactionType.DEPOSIT;

      if (!isSameDeposit) {
        throw conflict("Idempotency key already used for a different operation");
      }
      if (existing.status !== TransactionStatus.CREDITED) {
        throw conflict("The previous deposit with this key is not complete");
      }

      const existingWallet = await this.walletRepository.findByUserId(
        userId,
        tx,
      );
      if (!existingWallet) {
        throw notFound("Wallet does not exist");
      }
      return existingWallet;
    }

    const deposit = await this.transactionRepository.createDeposit(
      userId,
      amount,
      idempotencyKey,
      tx,
    );
    const updatedWallet = await this.walletRepository.credit(userId, amount, tx);
    if (!updatedWallet) {
      throw notFound("Wallet does not exist");
    }

    await this.ledgerRepository.create(
      userId,
      deposit.id,
      amount,
      LedgerType.CREDIT,
      tx,
    );

    await this.transactionRepository.updateStatus(
      deposit.id,
      TransactionStatus.CREDITED,
      tx,
    );

    return updatedWallet;
  }
  /*
   Get Wallet for a user
    1. First check which shard the user belongs to
    2. get the wallet from the shard
    3. return the wallet
  */
  async getWallet(userId: bigint): Promise<Wallet | null> {
    const shardId = ShardResolver.getUserShardId(userId);
    const client = connectionManager.getClient(shardId);
    return await this.walletRepository.findByUserId(userId, client);
  }

  /*
   Add Money to wallet for a user
    1. First check which shard the user belongs to
    2. create transaction in the shard
    3. get the wallet from the shard with lock
    4. if wallet does not exist, throw error
    5. update the wallet balance and version
    6. create a ledger entry for the transaction
    7. return the updated wallet
   */
  async addMoneyToWallet(
    userId: bigint,
    amount: bigint,
    idempotencyKey: string,
  ): Promise<Wallet> {
    if (amount <= 0n) {
      throw badRequest("Deposit amount must be positive");
    }

    const shardId = ShardResolver.getUserShardId(userId);
  const run = () =>
  connectionManager.exceuteInTransaction(shardId, (tx) =>
    this.processDeposit(userId, amount, idempotencyKey, tx),
  );
    try {
      return await run();
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        return run();
      }

      throw error;
    }
    
  }
  /*
    Debit and credit operations should be done in a transaction to ensure atomicity and consistency. The above methods are designed to be called within a transaction context, ensuring that all operations either complete successfully or roll back in case of an error.
  */

  async debit(
    userId: bigint,
    amount: bigint,
    transactionId: bigint,
    tx: any,
  ): Promise<Wallet | null> {
    await this.ledgerRepository.create(
      userId,
      transactionId!,
      amount,
      LedgerType.DEBIT,
      tx,
    );
    const updatedWallet = await this.walletRepository.debit(userId, amount, tx);
    if (!updatedWallet) {
      throw conflict("Insufficient balance or wallet does not exist");
    }
    return updatedWallet;
  }

  async credit(
    userId: bigint,
    amount: bigint,
    transactionId: bigint,
    tx: any,
  ): Promise<Wallet | null> {
    await this.ledgerRepository.create(
      userId,
      transactionId!,
      amount,
      LedgerType.CREDIT,
      tx,
    );
    const updatedWallet = await this.walletRepository.credit(
      userId,
      amount,
      tx,
    );
    if (!updatedWallet) {
      throw notFound("Wallet does not exist");
    }
    return updatedWallet;
  }

  async reverseDebit(
    userId: bigint,
    amount: bigint,
    transactionId: bigint,
  ): Promise<Transaction> {
    const shardId = ShardResolver.getUserShardId(userId);
    const client = connectionManager.getClient(shardId);
    const run = () =>
      connectionManager.exceuteInTransaction(shardId, async (tx) => {
        const transaction = await this.transactionRepository.findById(
          transactionId,
          tx,
        );
        if (!transaction) {
          throw notFound("Transaction does not exist");
        }
        if (transaction.status === TransactionStatus.REVERSED) {
          return transaction;
        }
        if (transaction.status !== TransactionStatus.DEBITED) {
          throw conflict("Only a debited transfer can be reversed");
        }

        await this.ledgerRepository.create(
          userId,
          transactionId,
          amount,
          LedgerType.REVERSAL,
          tx,
        );

        const refundedWallet = await this.walletRepository.credit(
          userId,
          amount,
          tx,
        );
        if (!refundedWallet) {
          throw notFound("Sender wallet does not exist");
        }

        const reversedTransaction =
          await this.transactionRepository.updateStatus(
            transactionId,
            TransactionStatus.REVERSED,
            tx,
          );
        if (!reversedTransaction) {
          throw new Error("Failed to mark transfer as reversed");
        }
        return reversedTransaction;
      });

    try {
      return await run();
    } catch (error) {
      if (
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        error.code !== "P2002"
      ) {
        throw error;
      }

      const existing = await this.transactionRepository.findById(
        transactionId,
        client,
      );
      if (existing?.status === TransactionStatus.REVERSED) {
        return existing;
      }
      throw error;
    }
  }

  async userLedgerHistory(userId: bigint) {
    const shardId = ShardResolver.getUserShardId(userId);
    const client = connectionManager.getClient(shardId);

    return await this.ledgerRepository.getHistory(userId, client);
  }
}
