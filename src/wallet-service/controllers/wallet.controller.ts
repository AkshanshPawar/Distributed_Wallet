import { Request, Response } from "express";
import { WalletService } from "../services/wallet.service.js";
import { WalletResponseDTO } from "../../shared/dtos/wallet.dto.js";
import { LedgerEntry, Wallet } from "../../shared/types/shared-types.js";
import { badRequest, notFound } from "../../utils/api-error.js";
import { parsePositiveBigInt } from "../../shared/utils/parser.js";

function toResponse(wallet: Wallet): WalletResponseDTO {
  return {
    id: wallet.id.toString(),
    user_id: wallet.user_id.toString(),
    balance: wallet.balance.toString(),
    version: wallet.version,
    createdAt: wallet.created_at.toISOString(),
    updatedAt: wallet.updated_at.toISOString(),
  };
}
function toLedgerResponse(entry: LedgerEntry) {
  return {
    id: entry.id.toString(),
    user_id: entry.user_id.toString(),
    transaction_id: entry.transaction_id.toString(),
    amount: entry.amount.toString(),
    type: entry.type,
    created_at: entry.created_at.toISOString(),
  };
}

export class WalletController {
  private walletService: WalletService;

  constructor() {
    this.walletService = new WalletService();
  }

  async createWallet(req: Request, res: Response): Promise<void> {
    const userId = parsePositiveBigInt(req.body?.user_id, "user_id");
    const wallet = await this.walletService.createWallet(userId);
    res.status(201).json(toResponse(wallet));
  }

  async getWallet(req: Request, res: Response): Promise<void> {
    const userId = parsePositiveBigInt(req.params.userId, "userId");
    const wallet = await this.walletService.getWallet(userId);
    if (!wallet) throw notFound("Wallet not found");
    res.status(200).json(toResponse(wallet));
  }

  async addMoney(req: Request, res: Response): Promise<void> {
    const userId = parsePositiveBigInt(req.params.userId, "userId");
    const amount = parsePositiveBigInt(req.body?.amount, "amount");
    const idempotencyKey: unknown =
      req.get("x-idempotency-key");
    if (typeof idempotencyKey !== "string") {
      throw badRequest("An idempotency key is required");
    }

    const wallet = await this.walletService.addMoneyToWallet(
      userId,
      amount,
      idempotencyKey,
    );
     res.setHeader("x-idempotency-key", idempotencyKey);
    res.status(200).json(toResponse(wallet));
  }

  async userLedger(req: Request, res: Response): Promise<void> {
    const userId = parsePositiveBigInt(req.params.userId, "userId");
    const ledgerHistory = await this.walletService.userLedgerHistory(userId);
    res.status(200).json(ledgerHistory.map(toLedgerResponse));
  }
}
