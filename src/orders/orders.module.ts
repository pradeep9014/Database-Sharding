import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { DatabaseModule } from 'src/database/database.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from './entities/order.entity';

@Module({
  imports: [DatabaseModule, TypeOrmModule.forFeature([Order], 'shard1'),
    TypeOrmModule.forFeature([Order], 'shard2'),],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule { }
