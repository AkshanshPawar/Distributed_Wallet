import { TransactionService } from "../../transaction-service/services/transaction.service.js";
import { SagaContext } from "../types/saga-context.js";
import { SagaStep } from "../types/saga-steps.js";

export class CreateTransactionStep implements SagaStep {
  private transactionService: TransactionService;
  constructor() {
    this.transactionService = new TransactionService();
  }
  getName(): string {
    return "CreateTransactionStep";
  }
  async execute(context: SagaContext): Promise<SagaContext> {
    const existing =
      await this.transactionService.getTransactionByIdempotencyKey(
        context.idempotencyKey,
        context.fromUser,
      );
    if (existing) {
      context.transaction = existing;
      return context;
    }
    const transaction = await this.transactionService.createTransaction(
      context.fromUser,
      context.toUser,
      context.amount,
      context.idempotencyKey,
    );
    context.transaction = transaction;
    return context;
  }
  async compensate(_context: SagaContext): Promise<void> {}
}
