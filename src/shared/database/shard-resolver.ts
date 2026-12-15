import { ShardId } from "../types/shared-types.js";

export class ShardResolver {
  static getUserShardId(userId: bigint | number) {
    const userIdNum = typeof userId === 'bigint' ? Number(userId) : userId;
    const shardId = (userIdNum % 2) == 0 ? ShardId.SHARD_1 : ShardId.SHARD_2;
    return shardId;
  }

  static getShardName(userId: bigint | number) {
    const shardId = this.getUserShardId(userId);
    if (shardId == 1) {
      return "shard_1";
    } else {
      return "shard_2";
    }
  }

  static areOnSameShard(userId1: bigint | number, userId2: bigint | number) {
    return this.getUserShardId(userId1) == this.getUserShardId(userId2);
  }
}
