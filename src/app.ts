import express, { Express } from "express";
import { errorHandler } from "./shared/middlewares/error-handler.js";
import { routeNotFound } from "./shared/middlewares/route-not-found.js";
import helmet from "helmet";
import cors from "cors";
import walletRouter from "./api-gateway/wallet.router.js";
const app: Express = express();

app.use(express.json());
app.use(express.text());
app.use(express.urlencoded());
app.use(helmet());
app.use(cors());
app.get("/health", (_req, res) => {
  console.log("Exceuted health route");
  res.json({
    status: "ok!",
    timestamp: new Date().toISOString(),
  });
});
app.use('/api/wallet',walletRouter);
//error handlers
app.use(routeNotFound);
app.use(errorHandler);
export { app };
