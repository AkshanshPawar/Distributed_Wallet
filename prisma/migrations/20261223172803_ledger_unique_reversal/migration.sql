/*
  Warnings:

  - A unique constraint covering the columns `[transaction_id,user_id,type]` on the table `ledger` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `ledger` MODIFY `type` ENUM('DEBIT', 'CREDIT', 'REVERSAL') NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX `ledger_transaction_id_user_id_type_key` ON `ledger`(`transaction_id`, `user_id`, `type`);
