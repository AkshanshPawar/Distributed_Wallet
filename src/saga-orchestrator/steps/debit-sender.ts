import { SagaStep } from "../types/saga-steps.js";
import { SagaContext } from "../types/saga-context.js";
import { WalletService } from "../../wallet-service/services/wallet.service.js";
import { connectionManager } from "../../shared/database/connection-manager.js";

export class DebitSenderStep implements SagaStep {
  private walletService: WalletService;
  constructor() {
    this.walletService = new WalletService();
  }
  getName(): string {
    return "DebitSenderStep";
  }
  async execute(context: SagaContext): Promise<SagaContext> {
    if (!context.transaction) {
      throw new Error("Transaction not found");
    }
    const transaction = context.transaction;
    await connectionManager.exceuteInTransaction(
      context.formShardId,
      async (tx) => {
        const debitWallet = await this.walletService.debit(
          context.fromUser,
          context.amount,
          transaction.id,
          tx,
        );
        if (!debitWallet) {
          throw new Error(
            "Insufficient balance or concurrent modifications detected",
          );
        }
      },
    );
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
        context.formShardId,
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
