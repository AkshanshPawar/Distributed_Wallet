export enum ShardId {
  SHARD_1 = 1,
  SHARD_2 = 2,
}

export interface Wallet {
  id: bigint;
  user_id: bigint;
  balance: bigint;
  version: number;
  created_at: Date;
  updated_at: Date;
}

export enum LedgerType {
  DEBIT = "DEBIT",
  CREDIT = "CREDIT",
  REVERSAL = "REVERSAL",
}

export interface LedgerEntry {
  id: bigint;
  user_id: bigint;
  transaction_id: bigint;
  amount: bigint;
  type: LedgerType;
  created_at: Date;
}

export enum TransactionStatus {
  PENDING = "PENDING",
  DEBITED = "DEBITED",
  CREDITED = "CREDITED",
  FAILED = "FAILED",
  REVERSED = "REVERSED",
}

export interface Transaction {
  id: bigint;
  from_user: bigint | null;
  to_user: bigint;
  amount: bigint;
  status: TransactionStatus;
  idempotency_key: string;
  type: string | TransactionType;
  created_at: Date;
}

export enum TransactionType {
  TRANSFER = "TRANSFER",
  DEPOSIT = "DEPOSIT",
}
