import { SagaContext } from "../types/saga-context.js";
import { SagaStep } from "../types/saga-steps.js";
import { TransactionService } from "../../transaction-service/services/transaction.service.js";
import { TransactionStatus } from "../../shared/types/shared-types.js";
export class UpdateStatusDebitStep implements SagaStep {
  private transactionService: TransactionService;
  constructor() {
    this.transactionService = new TransactionService();
  }
  getName(): string {
    return "UpdateStatusDebitStep";
  }
  async execute(context: SagaContext): Promise<SagaContext> {
    if (!context.transaction) {
      throw new Error("Transaction not found");
    }
    const transaction = context.transaction;
    const updatedTransaction = await this.transactionService.updateStatus(
      transaction.id,
      TransactionStatus.DEBITED,
      context.fromUser,
    );
    context.transaction = updatedTransaction;
    return context;
  }
  async compensate(context: SagaContext): Promise<void> {
    if (!context.transaction) {
      throw new Error("Transaction not found");
    }
    try {
      await this.transactionService.updateStatus(
        context.transaction.id,
        TransactionStatus.PENDING,
        context.fromUser,
      );
    } catch (error) {
      console.error("Failed to revert transaction status", error);
    }
  }
}

export class UpdateStatusCreditStep implements SagaStep {
  private transactionService: TransactionService;
  constructor() {
    this.transactionService = new TransactionService();
  }
  getName(): string {
    return "UpdateStatusCreditStep";
  }
  async execute(context: SagaContext): Promise<SagaContext> {
    if (!context.transaction) {
      throw new Error("Transaction not found");
    }
    const transaction = context.transaction;
    const updatedTransaction = await this.transactionService.updateStatus(
      transaction.id,
      TransactionStatus.CREDITED,
      context.fromUser,
    );
    context.transaction = updatedTransaction;
    return context;
  }
  async compensate(context: SagaContext): Promise<void> {
    if (!context.transaction) {
      throw new Error("Transaction not found");
    }
    try {
      await this.transactionService.updateStatus(
        context.transaction.id,
        TransactionStatus.DEBITED,
        context.fromUser,
      );
    } catch (error) {
      console.error("Failed to revert transaction status", error);
    }
  }
}
