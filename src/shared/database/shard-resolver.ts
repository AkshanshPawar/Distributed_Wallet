import { ShardId } from "../types/shared-types.js";

class ShardResolver {
  static getUserShardId(userId: number) {
    const shardId = userId % 2 == 0 ? ShardId.SHARD_1 : ShardId.SHARD_2;
    return shardId;
  }

  static getShardName(userId: number) {
    const shardId = this.getUserShardId(userId);
    if (shardId == 1) {
      return "shard_1";
    } else {
      return "shard_2";
    }
  }

  static areOnSameShard(userId1: number, userId2: number) {
    return this.getUserShardId(userId1) == this.getUserShardId(userId2);
  }
}
