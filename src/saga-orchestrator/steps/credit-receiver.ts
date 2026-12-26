import { SagaStep } from "../types/saga-steps.js";
import { SagaContext } from "../types/saga-context.js";
import { WalletService } from "../../wallet-service/services/wallet.service.js";
import { connectionManager } from "../../shared/database/connection-manager.js";
import { Prisma } from "../../../generated/prisma/client.js";

const MAX_CREDIT_RETRIES = 3;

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

    let lastCreditError: unknown;
    for (let retry = 0; retry <= MAX_CREDIT_RETRIES; retry += 1) {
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
        context.creditCommited = true;
        return context;
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2002"
        ) {
          return context;
        }
        lastCreditError = error;
        if (retry < MAX_CREDIT_RETRIES) {
          await new Promise((resolve) =>
            setTimeout(resolve, 50 * 2 ** retry),
          );
        }
      }
    }
    console.error(
      "Receiver credit failed after retries; reversing sender debit",
      lastCreditError,
    );
    context.transaction = await this.creditReceiverStep.reverseDebit(
      context.fromUser,
      context.amount,
      transaction.id,
    );
    context.debitCommited = false;
    return context;
  }
  async compensate(_context: SagaContext): Promise<void> {}
}
