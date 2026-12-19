import { Request, Response, NextFunction } from "express";
import { ApiError } from "../../utils/api-error.js";

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (err instanceof ApiError) {
    const body: Record<string, unknown> = {
      success: false,
      message: err.message,
    };
    if (err.details) body.details = err.details;
    res.status(err.statusCode).json(body);
    return;
  }
  if ((err as { code?: string }).code === "P2002") {
    res
      .status(409)
      .json({ success: false, message: "Resource already exists" });
    return;
  }
  console.log("Error", err);
  const body: Record<string, unknown> = {
    success: false,
    message: "Something went wrong",
  };
  res.status(500).json(body);
}
