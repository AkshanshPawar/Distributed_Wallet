import { describe, expect, it } from "vitest";
import { parsePositiveBigInt } from "./parser.js";
import { ApiError } from "../../utils/api-error.js";

function expectBadRequest(action: () => unknown, expectedMessage: string) {
  let thrownError: unknown;

  try {
    action();
  } catch (error) {
    thrownError = error;
  }

  expect(thrownError).toBeInstanceOf(ApiError);
  expect((thrownError as ApiError).statusCode).toBe(400);
  expect((thrownError as ApiError).message).toBe(expectedMessage);
}   
describe("ParsepositiveBigInt", () => {
  it("should convert a positive integer string to bigint", () => {
    const result = parsePositiveBigInt("123", "userId");
    expect(result).toBe(123n);
  });
  it("should convert a safe integer number to bigint", () => {
    const result = parsePositiveBigInt(123, "userId");
    expect(result).toBe(123n);
  });

  it("should accept the maximum signed 64-bit integer", () => {
    const result = parsePositiveBigInt("9223372036854775807", "userId");
    expect(result).toBe(9223372036854775807n);
  });
  it("should reject zero", () => {
    expectBadRequest(
      () => parsePositiveBigInt("0", "userId"),
      "userId must be a positive integer",
    );
  });
  it("should reject negative numbers", () => {
    expectBadRequest(
      () => parsePositiveBigInt("-123", "userId"),
      "userId must be a positive integer",
    );
  });
  it("should reject decimal numbers", () => {
    expectBadRequest(
      () => parsePositiveBigInt("12.5", "userId"),
      "userId must be a positive integer",
    );
  });
  it("should reject unsupported input types", () => {
    expectBadRequest(
      () => parsePositiveBigInt(null, "userId"),
      "userId must be a positive integer",
    );
  });
  it("should reject unsafe JavaScript numbers", () => {
    expectBadRequest(
      () => parsePositiveBigInt(Number.MAX_SAFE_INTEGER + 1, "userId"),
      "userId must be a positive integer (send large values as strings)",
    );
  });

  it("should reject values exceeding the maximum signed 64-bit integer", () => {
    expectBadRequest(
      () => parsePositiveBigInt("9223372036854775808", "userId"),
      "userId is too large",
    );
  });
});
