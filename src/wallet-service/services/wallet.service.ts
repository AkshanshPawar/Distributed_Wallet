import { WalletRepository } from "../../shared/repositories/wallet.repository.js";
import { LedgerRepository } from "../../shared/repositories/ledger.reposiory.js";
import { Wallet, LedgerType } from "../../shared/types/shared-types.js";
import { connectionManager } from "../../shared/database/connection-manager.js";
import { ShardResolver } from "../../shared/database/shard-resolver.js";
import { conflict } from "../../utils/api-error.js";

export class WalletService {
  private walletRepository: WalletRepository;
  private ledgerRepository: LedgerRepository;
  constructor() {
    this.walletRepository = new WalletRepository();
    this.ledgerRepository = new LedgerRepository();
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
        throw new Error("Wallet already exists");
      }
      return await this.walletRepository.create(userId, tx);
    });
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
    transactionId?: bigint,
  ): Promise<Wallet> {
    const shardId = ShardResolver.getUserShardId(userId);
    return await connectionManager.exceuteInTransaction(shardId, async (tx) => {
      //lock wallet row to prevent concurrent modifications
      const wallet = await this.walletRepository.findByUserIdWithLock(
        userId,
        tx,
      );
      if (!wallet) {
        throw new Error("Wallet does not exist");
      }
      const newBalance = wallet.balance + amount;
      const updatedWallet = await this.walletRepository.updateBalance(
        wallet.id,
        newBalance,
        wallet.version,
        tx,
      );
      if (!updatedWallet) {
        throw new Error("Concurrent modification detected, please try again");
      }
      if (transactionId) {
        await this.ledgerRepository.create(
          userId,
          transactionId,
          amount,
          LedgerType.CREDIT,
          tx,
        );
      }
      return updatedWallet;
    });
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
    const updatedWallet = await this.walletRepository.debit(userId, amount, tx);
    if (!updatedWallet) {
      throw conflict("Insufficient balance or wallet does not exist");
    }
    await this.ledgerRepository.create(
      userId,
      transactionId!,
      amount,
      LedgerType.DEBIT,
      tx,
    );
    return updatedWallet;
  }

  async credit(
    userId: bigint,
    amount: bigint,
    transactionId: bigint,
    tx: any,
  ): Promise<Wallet | null> {
    const updatedWallet = await this.walletRepository.credit(
      userId,
      amount,
      tx,
    );
    if (!updatedWallet) {
      throw new Error("Wallet does not exist");
    }
    await this.ledgerRepository.create(
      userId,
      transactionId!,
      amount,
      LedgerType.CREDIT,
      tx,
    );
    return updatedWallet;
  }
  async userLedgerHistory(userId: bigint) {
    const shardId = ShardResolver.getUserShardId(userId);
    const client = connectionManager.getClient(shardId);

    return await this.ledgerRepository.getHistory(userId, client);
  }
}
