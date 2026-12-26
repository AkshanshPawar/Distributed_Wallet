import {
  Transaction,
  TransactionStatus,
} from "../../shared/types/shared-types.js";
import { TransactionService } from "../../transaction-service/services/transaction.service.js";
import { conflict, notFound } from "../../utils/api-error.js";
import { WalletService } from "../../wallet-service/services/wallet.service.js";
import { SagaContext } from "../types/saga-context.js";
import { SagaStep } from "../types/saga-steps.js";

export class CreateTransactionStep implements SagaStep {
  private transactionService: TransactionService;
  private walletService: WalletService;
  constructor() {
    this.transactionService = new TransactionService();
    this.walletService = new WalletService();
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
      return this.useExistingTransaction(context, existing);
    }
    const checkReceiverWallet = await this.walletService.getWallet(
      context.toUser,
    );
    if (!checkReceiverWallet) {
      throw notFound("Receiver wallet does not exist");
    }
    const result = await this.transactionService.createTransaction(
      context.fromUser,
      context.toUser,
      context.amount,
      context.idempotencyKey,
    );
    if (!result.created) {
      return this.useExistingTransaction(context, result.transaction);
    }

    context.transaction = result.transaction;
    context.isReplay = false;
    return context;
  }

  private useExistingTransaction(
    context: SagaContext,
    existing: Transaction,
  ): SagaContext {
    const isSameTransfer =
      existing.from_user === context.fromUser &&
      existing.to_user === context.toUser &&
      existing.amount === context.amount;

    if (!isSameTransfer) {
      throw conflict("Idempotency key already used for a different transfer");
    }

    if (
      existing.status === TransactionStatus.PENDING ||
      existing.status === TransactionStatus.DEBITED
    ) {
      throw conflict("Transfer is already in progress");
    }

    context.transaction = existing;
    context.isReplay =
      existing.status === TransactionStatus.CREDITED ||
      existing.status === TransactionStatus.REVERSED;
    return context;
  }

  async compensate(_context: SagaContext): Promise<void> {}
}
