import { badRequest } from "../../utils/api-error.js";

const MAX_BIGINT = 9223372036854775807n;

export function parsePositiveBigInt(raw: unknown, field: string): bigint {
  if (typeof raw === "number") {
    if (!Number.isSafeInteger(raw)) {
      throw badRequest(`${field} must be a positive integer (send large values as strings)`);
    }
    raw = String(raw);
  }
  if (typeof raw !== "string" || !/^[1-9]\d{0,18}$/.test(raw)) {
    throw badRequest(`${field} must be a positive integer`);
  }
  const value = BigInt(raw);
  if (value > MAX_BIGINT) throw badRequest(`${field} is too large`);
  return value;
}