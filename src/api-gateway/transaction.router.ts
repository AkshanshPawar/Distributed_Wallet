import { Router } from "express";
import { idempotencyMiddleware } from "../shared/middlewares/idempotency.middleware.js";
import { TransactionController } from "../transaction-service/controllers/transaction.controller.js";

const transactionRouter: Router = Router();
const transactionController = new TransactionController();

transactionRouter.post(
  "/transfer",
  idempotencyMiddleware,
  transactionController.transfer.bind(transactionController),
);
transactionRouter.get("/history/:userId",transactionController.history.bind(transactionController));

export default transactionRouter;