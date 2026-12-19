import express, { Express } from "express";
import helmet from "helmet";
import cors from "cors";
import { errorHandler } from "./shared/middlewares/error-handler.js";
import { routeNotFound } from "./shared/middlewares/route-not-found.js";
import walletRouter from "./api-gateway/wallet.router.js";
import transactionRouter from "./api-gateway/transaction.router.js";

const app: Express = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "10kb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});
app.use("/api/wallet", walletRouter);
app.use("/api/transactions", transactionRouter);
app.use(routeNotFound);
app.use(errorHandler);

export { app };