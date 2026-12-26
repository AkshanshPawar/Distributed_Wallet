import { SagaStep } from "../types/saga-steps.js";
import { SagaContext } from "../types/saga-context.js";
import { WalletService } from "../../wallet-service/services/wallet.service.js";
import { connectionManager } from "../../shared/database/connection-manager.js";
import { Prisma } from "../../../generated/prisma/client.js";

export class CreditReceiverStep implements SagaStep {
  private creditReceiverStep: WalletService;
  constructor() {
    this.creditReceiverStep = new WalletService();
  }
  getName(): string {
    return "CreditReceiverStep";
  }
  async execute(context: SagaContext): Promise<SagaContext> {
    if (!context.transaction) {
      throw new Error("Transaction not found");
    }
    const transaction = context.transaction;
    try {
      await connectionManager.exceuteInTransaction(
        context.toShardId,
        async (tx) => {
          await this.creditReceiverStep.credit(
            context.toUser,
            context.amount,
            transaction.id,
            tx,
          );
        },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        return context;
      }
      throw error;
    }
    context.creditCommited = true;
    return context;
  }
  async compensate(context: SagaContext): Promise<void> {
    if (!context.transaction) {
      throw new Error("Transaction not found");
    }
    const transaction = context.transaction;
    if (context.creditCommited) {
      await connectionManager.exceuteInTransaction(
        context.toShardId,
        async (tx) => {
          const debitWallet = await this.creditReceiverStep.debit(
            context.toUser,
            context.amount,
            transaction.id,
            tx,
          );
          if (!debitWallet) {
            throw new Error(
              "Failed to compensate credit : Manual intervention required",
            );
          }
        },
      );
    }
  }
}
