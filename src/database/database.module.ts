
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { Order } from '../orders/entities/order.entity';
import { DatabaseService } from './database.service';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      name: 'shard1',
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.get<string>('DB_SHARD1_HOST'),
        port: config.get<number>('DB_SHARD1_PORT'),
        username: config.get<string>('DB_SHARD1_USER'),
        password: config.get<string>('DB_SHARD1_PASSWORD'),
        database: config.get<string>('DB_SHARD1_NAME'),
        autoLoadEntities: true,
        synchronize: true,  // Production  should be false and migrations need to be implamented
      }),
    }),

    TypeOrmModule.forRootAsync({
      name: 'shard2',
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.get<string>('DB_SHARD2_HOST'),
        port: config.get<number>('DB_SHARD2_PORT'),
        username: config.get<string>('DB_SHARD2_USER'),
        password: config.get<string>('DB_SHARD2_PASSWORD'),
        database: config.get<string>('DB_SHARD2_NAME'),
        autoLoadEntities: true,
        synchronize: true,  // Production  should be false and migrations need to be implamented
      }),
    }),
  ],
  providers: [DatabaseService],
  exports: [DatabaseService]
})
export class DatabaseModule { }
