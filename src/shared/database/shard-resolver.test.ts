import { describe, expect, it } from "vitest";
import { ShardResolver } from "./shard-resolver.js";
import { ShardId } from "../types/shared-types.js";

describe("ShardResolver", () => {
  it("should map even IDs to SHARD_1", () => {
    const userId = 24n;
    const result = ShardResolver.getUserShardId(userId);
    expect(result).toBe(ShardId.SHARD_1);
  });
  it("should map odd IDs to SHARD_2", () => {
    const userId = 25n;
    const result = ShardResolver.getUserShardId(userId);
    expect(result).toBe(ShardId.SHARD_2);
  });
  it("should return true if user belong to same shard", () => {
    const userId1 = 24n;
    const userId2 = 28n;
    const result = ShardResolver.areOnSameShard(userId1, userId2);
    expect(result).toBe(true);
  });
  it("should return false if user belong to different shard", () => {
    const userId1 = 24n;
    const userId2 = 25n;
    const result = ShardResolver.areOnSameShard(userId1, userId2);
    expect(result).toBe(false);
  });
  it("should return shard_1 for even Ids", () => {
    const userId = 24n;
    const result = ShardResolver.getShardName(userId);
    expect(result).toBe("shard_1");
  });
  it("should return shard_2 for odd Ids", () => {
    const userId = 25n;
    const result = ShardResolver.getShardName(userId);
    expect(result).toBe("shard_2");
  });
  it("should route large IDs correctly", () => {
    expect(ShardResolver.getUserShardId(9007199254740992n)).toBe(
      ShardId.SHARD_1,
    );
    expect(ShardResolver.getUserShardId(9007199254740993n)).toBe(
      ShardId.SHARD_2,
    );
  });
});
