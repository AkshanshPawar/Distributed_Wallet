import { ShardId } from "../types/shared-types.js";

export class ShardResolver {
  static getUserShardId(userId: bigint): ShardId {
    return userId % 2n === 0n ? ShardId.SHARD_1 : ShardId.SHARD_2;
  }
  static getShardName(userId: bigint): string {
    return this.getUserShardId(userId) === ShardId.SHARD_1
      ? "shard_1"
      : "shard_2";
  }
  static areOnSameShard(a: bigint, b: bigint): boolean {
    return this.getUserShardId(a) === this.getUserShardId(b);
  }
}
