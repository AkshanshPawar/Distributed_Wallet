import express, { Express } from "express";
import { errorHandler } from "./shared/middlewares/error-handler.js";
import { routeNotFound } from "./shared/middlewares/route-not-found.js";
import helmet from "helmet";
import cors from "cors";
const app: Express = express();

app.use(express.json());
app.use(express.text());
app.use(express.urlencoded());
app.use(helmet());
app.use(cors());

//error handlers
app.use(routeNotFound);
app.use(errorHandler);
export { app };
