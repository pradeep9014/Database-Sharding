import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { createHash } from 'crypto';
import { DataSource } from 'typeorm';
import { ShardName, TOTAL_SHARDS } from './database.constants';

@Injectable()
export class DatabaseService {

    constructor(
        @InjectDataSource('shard1')
        private readonly shard1: DataSource,

        @InjectDataSource('shard2')
        private readonly shard2: DataSource,
    ) { }


    getShardName(customerId: string): ShardName {
        if (!customerId || !customerId.trim()) {
            throw new Error('customerId is required');
        }

        const hash = createHash('sha256')
            .update(customerId.trim(), 'utf8')
            .digest();

        const hashValue = hash.readUInt32BE(0);

        const shardIndex = hashValue % TOTAL_SHARDS;

        return shardIndex === 0
            ? ShardName.SHARD_1
            : ShardName.SHARD_2;
    }


    getDataSource(customerId: string): DataSource {
        const shardName = this.getShardName(customerId);

        return shardName === ShardName.SHARD_1
            ? this.shard1
            : this.shard2;
    }

}
