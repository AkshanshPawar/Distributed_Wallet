import { Request, Response } from "express";
import { badRequest } from "../../utils/api-error.js";
import { parsePositiveBigInt } from "../../shared/utils/parser.js";
import { Transaction } from "../../shared/types/shared-types.js";
import { SagaOrchestrator } from "../../saga-orchestrator/services/saga-orchestrator.js";

function toResponse(transaction: Transaction) {
  return {
    id: transaction.id.toString(),
    from_user: transaction.from_user.toString(),
    to_user: transaction.to_user.toString(),
    amount: transaction.amount.toString(),
    status: transaction.status,
    idempotency_key: transaction.idempotency_key,
    created_at: transaction.created_at.toISOString(),
  };
}

export class TransactionController {
  private sagaOrchestrator: SagaOrchestrator;

  constructor() {
    this.sagaOrchestrator = new SagaOrchestrator();
  }

  async transfer(req: Request, res: Response): Promise<void> {
    const fromUser = parsePositiveBigInt(req.body?.from_user, "from_user");
    const toUser = parsePositiveBigInt(req.body?.to_user, "to_user");
    const amount = parsePositiveBigInt(req.body?.amount, "amount");
    const idempotencyKey: unknown =
      req.get("x-idempotency-key") ?? req.body?.idempotencyKey;

    if (fromUser === toUser) {
      throw badRequest("Cannot transfer to the same user");
    }
    if (typeof idempotencyKey !== "string") {
      throw badRequest("An idempotency key is required");
    }

    const transaction = await this.sagaOrchestrator.transfer(
      fromUser,
      toUser,
      amount,
      idempotencyKey,
    );
    res.status(201).json(toResponse(transaction));
  }
}