import { Request, Response } from "express";
import { badRequest } from "../../utils/api-error.js";
import { parsePositiveBigInt } from "../../shared/utils/parser.js";
import { Transaction } from "../../shared/types/shared-types.js";
import { SagaOrchestrator } from "../../saga-orchestrator/services/saga-orchestrator.js";
import { TransactionService } from "../services/transaction.service.js";

function toResponse(transaction: Transaction) {
  return {
    id: transaction.id.toString(),
    from_user: transaction.from_user?.toString() ?? null,
    to_user: transaction.to_user.toString(),
    amount: transaction.amount.toString(),
    status: transaction.status,
    idempotency_key: transaction.idempotency_key,
    type: transaction.type,
    created_at: transaction.created_at.toISOString(),
    
  };
}

export class TransactionController {
  private sagaOrchestrator: SagaOrchestrator;
  private transactionService : TransactionService;

  constructor() {
    this.sagaOrchestrator = new SagaOrchestrator();
    this.transactionService = new TransactionService();
  }

  async transfer(req: Request, res: Response): Promise<void> {
    const fromUser = parsePositiveBigInt(req.body?.from_user, "from_user");
    const toUser = parsePositiveBigInt(req.body?.to_user, "to_user");
    const amount = parsePositiveBigInt(req.body?.amount, "amount");
    const idempotencyKey: unknown =
      req.get("x-idempotency-key");

    if (fromUser === toUser) {
      throw badRequest("Cannot transfer to the same user");
    }
    if (typeof idempotencyKey !== "string") {
      throw badRequest("An idempotency key is required");
    }

    const result = await this.sagaOrchestrator.transfer(
      fromUser,
      toUser,
      amount,
      idempotencyKey,
    );
    res
      .status(result.replayed ? 200 : 201)
      .json(toResponse(result.transaction));
  }
  async history(req : Request,res : Response) : Promise<void>{
    const userId = parsePositiveBigInt(req.params.userId, "userId");
    const history = await this.transactionService.getHistory(userId);
    res.status(200).json(history.map(toResponse));
  }
}