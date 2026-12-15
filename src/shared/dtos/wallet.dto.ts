export interface CreateWalletDTO {
  user_id: number;
}

export interface AddMoneyDTO {
  user_id: number;
  amount: number;
  transactionId: number;
}

export interface WalletResponseDTO {
  id: string;
  user_id: string;
  balance: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}
