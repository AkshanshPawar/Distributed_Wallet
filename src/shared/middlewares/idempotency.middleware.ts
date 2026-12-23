import { Request, Response, NextFunction } from "express";
import { IdempotencyUtil } from "../utils/idempotency.js";
import { badRequest } from "../../utils/api-error.js";

export function idempotencyMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const idempotencyKey = req.headers["x-idempotency-key"];
  if (typeof idempotencyKey !== "string") {
    return next(badRequest("x-idempotency-key header is required"));
  }
  if (!IdempotencyUtil.isValidKey(idempotencyKey)) {
    return next(badRequest("Invalid idempotency key format"));
  }
  next();
}
