import { describe, expect, it } from "vitest";
import { ShardResolver } from "./shard-resolver.js";
import { ShardId } from "../types/shared-types.js";

describe("ShardResolver", () => {
  it("should map even IDs to SHARD_1", () => {
    const userId = 24n;
    const result = ShardResolver.getUserShardId(userId);
    expect(result).toBe(ShardId.SHARD_1);
  });
});
