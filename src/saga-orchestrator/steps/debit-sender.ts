import { SagaStep } from "../types/saga-steps.js";
import { SagaContext } from "../types/saga-context.js";
import { WalletService } from "../../wallet-service/services/wallet.service.js";
import { connectionManager } from "../../shared/database/connection-manager.js";
import { ApiError } from "../../utils/api-error.js";
import { TransactionService } from "../../transaction-service/services/transaction.service.js";
import { TransactionStatus } from "../../shared/types/shared-types.js";
import { Prisma } from "../../../generated/prisma/client.js";

export class DebitSenderStep implements SagaStep {
  private walletService: WalletService;
  private transactionService: TransactionService;
  constructor() {
    this.walletService = new WalletService();
    this.transactionService = new TransactionService();
  }
  getName(): string {
    return "DebitSenderStep";
  }
  async execute(context: SagaContext): Promise<SagaContext> {
    if (!context.transaction) {
      throw new Error("Transaction not found");
    }
    const transaction = context.transaction;
    try {
      const updatedTransaction = await connectionManager.exceuteInTransaction(
        context.fromShardId,
        async (tx) => {
          const debitWallet = await this.walletService.debit(
            context.fromUser,
            context.amount,
            transaction.id,
            tx,
          );
          if (!debitWallet) {
            throw new ApiError(
              409,
              "Insufficient balance or concurrent modifications detected",
            );
          }
          return this.transactionService.updateStatusInTransaction(
            transaction.id,
            TransactionStatus.DEBITED,
            tx,
          );
        },
      );
      context.transaction = updatedTransaction;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        return context;
      }
      throw error;
    }
    context.debitCommited = true;
    return context;
  }
  async compensate(context: SagaContext): Promise<void> {
    if (!context.transaction) {
      throw new Error("Transaction not found");
    }
    if (!context.debitCommited) {
      return;
    }

    const transaction = context.transaction;
    if (context.fromQueryRunner) {
      await (context.fromQueryRunner as any).$rollback();
      context.fromQueryRunner = undefined;
      return;
    }
    if (context.debitCommited) {
      await connectionManager.exceuteInTransaction(
        context.fromShardId,
        async (tx) => {
          await this.walletService.credit(
            context.fromUser,
            context.amount,
            transaction.id,
            tx,
          );
        },
      );
    }
    context.debitCommited = false;
  }
}
