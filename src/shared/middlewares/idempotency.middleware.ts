import { Request, Response, NextFunction } from "express";
import { IdempotencyUtil } from "../utils/idempotency.js";
import { badRequest } from "../../utils/api-error.js";

export function idempotencyMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const idempotencyKey =
    (req.headers["x-idempotency-key"] as string) || req.body?.idempotencyKey;
  if (!idempotencyKey) {
    const newKey = IdempotencyUtil.generateKey();
    req.headers["x-idempotency-key"] = newKey;
    if (req.body) {
      req.body.idempotencyKey = newKey;
    }
  } else if (!IdempotencyUtil.isValidKey(idempotencyKey)) {
    next(badRequest("Invalid idempotency key format"));
    return;
  }
  (req as any).idempotencyKey =
    req.headers["x-idempotency-key"] || req.body?.idempotencyKey;
  next();
}
