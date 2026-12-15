import { PrismaClient, Prisma } from "../../../generated/prisma/client.js";
import { LedgerEntry, LedgerType } from "../types/shared-types.js";

export class LedgerRepository {
  async create(
    userId: bigint,
    transactionId: bigint,
    amount: bigint,
    type: LedgerType,
    tx: Prisma.TransactionClient,
  ): Promise<LedgerEntry> {
    const ledgerEntity = await tx.ledger.create({
      data: {
        user_id: userId,
        transaction_id: transactionId,
        amount: amount,
        type: type,
      },
    });
    return this.mapToLedgerEntry(ledgerEntity);
  }
  async getHistory(
    userId: bigint,
    tx: PrismaClient | Prisma.TransactionClient,
  ): Promise<LedgerEntry[]> {
    const ledgerEntities = await tx.ledger.findMany({
      where: {
        user_id: userId,
      },
      orderBy: {
        created_at: "desc",
      },
    });
    return ledgerEntities.map((entity) => this.mapToLedgerEntry(entity));
  }

  async findById(
    ledgerId: bigint,
    tx: PrismaClient | Prisma.TransactionClient,
  ): Promise<LedgerEntry | null> {
    const ledgerEntity = await tx.ledger.findUnique({
      where: {
        id: ledgerId,
      },
    });
    return ledgerEntity ? this.mapToLedgerEntry(ledgerEntity) : null;
  }

  private mapToLedgerEntry(entity: {
    id: bigint;
    user_id: bigint;
    transaction_id: bigint;
    amount: bigint;
    type: string | LedgerType;
    created_at: Date;
  }): LedgerEntry {
    return {
      id: entity.id,
      user_id: entity.user_id,
      transaction_id: entity.transaction_id,
      amount: entity.amount,
      type: entity.type as LedgerType,
      created_at: entity.created_at,
    };
  }
}
