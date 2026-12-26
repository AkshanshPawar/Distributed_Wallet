import { ShardResolver } from "../../shared/database/shard-resolver.js";
import { TransactionStatus } from "../../shared/types/shared-types.js";
import { TransactionService } from "../../transaction-service/services/transaction.service.js";
import { CreateTransactionStep } from "../steps/create-transaction.js";
import { CreditReceiverStep } from "../steps/credit-receiver.js";
import { DebitSenderStep } from "../steps/debit-sender.js";
import { UpdateStatusCreditStep } from "../steps/update-status.js";
import {
  SagaContext,
  SagaTransferResult,
} from "../types/saga-context.js";
import { SagaStep } from "../types/saga-steps.js";

export class SagaOrchestrator {
  private transactionService: TransactionService;
  private steps: SagaStep[];

  constructor() {
    this.transactionService = new TransactionService();
    this.steps = [
      new CreateTransactionStep(),
      new DebitSenderStep(),
      new CreditReceiverStep(),
      new UpdateStatusCreditStep(),
    ];
  }

  async transfer(
    fromUser: bigint,
    toUser: bigint,
    amount: bigint,
    idempotencyKey: string,
  ): Promise<SagaTransferResult> {
    if (amount <= 0) {
      throw new Error("Transfer amount must be postive");
    }
    if (fromUser === toUser) {
      throw new Error("Cannot transfer to same user");
    }
    const fromShardId = ShardResolver.getUserShardId(fromUser);
    const toShardId = ShardResolver.getUserShardId(toUser);
    const context: SagaContext = {
      fromUser,
      toUser,
      amount,
      idempotencyKey,
      fromShardId,
      toShardId,
    };
    const completedSteps: SagaStep[] = [];
    try {
      for (let i = 0; i < this.steps.length; i++) {
        const step = this.steps[i];
        console.log(
          `Executing step ${i + 1}/${this.steps.length} : ${step.getName()}`,
        );

        if (context.transaction) {
          const status = context.transaction.status;
          if (status === TransactionStatus.CREDITED) {
            return {
              transaction: context.transaction,
              replayed: context.isReplay === true,
            };
          }
          if (status === TransactionStatus.REVERSED) {
            return {
              transaction: context.transaction,
              replayed: context.isReplay === true,
            };
          }
          if (status === TransactionStatus.FAILED) {
            throw new Error("Transaction Failed");
          }
          if (status === TransactionStatus.DEBITED) {
            if (i < 2) {
              continue;
            }
          }
        }
        const updatedContext = await step.execute(context);
        Object.assign(context, updatedContext);
        completedSteps.push(step);
      }
      if (!context.transaction) {
        throw new Error("Transaction not found after saga execution");
      }

      return {
        transaction: context.transaction,
        replayed: context.isReplay === true,
      };
    } catch (error) {
      const debitNeedsRecovery =
        context.transaction?.status === TransactionStatus.DEBITED;
      if (debitNeedsRecovery) {
        console.error(
          "Transfer remains debited; leaving it for recovery",
          error,
        );
      } else {
        await this.compensate(completedSteps, context);
      }
      if (context.transaction && !debitNeedsRecovery) {
        try {
          await this.transactionService.updateStatus(
            context.transaction.id,
            TransactionStatus.FAILED,
            fromUser,
          );
        } catch (error) {
          console.log(
            "Failed to update the transaction status to failed",
            error,
          );
        }
      }
      throw error;
    }
  }
  private async compensate(
    completedSteps: SagaStep[],
    context: SagaContext,
  ): Promise<void> {
    for (let i = completedSteps.length - 1; i >= 0; i--) {
      const step = completedSteps[i];
      try {
        console.log(`Compensating step : ${step.getName()}`);
        await step.compensate(context);
      } catch (compensateError) {
        console.error(
          `Failed to compensate step ${step.getName()}: `,
          compensateError,
        );
        if (step.getName() === "DebitSenderStep") {
          console.log(
            "CRITICAL : Failed to compensate debit - manual intervention required",
          );
        }
      }
    }
  }

  getSteps(): SagaStep[] {
    return [...this.steps];
  }
}
