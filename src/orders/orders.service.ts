import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { Order } from './entities/order.entity';
import { randomUUID } from 'crypto';
import { CreateOrderDto } from './dto/order.dto';
import { createReadStream, unlink } from 'fs';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { ShardName } from 'src/database/database.constants';
import csv from "csv-parser"
import { CsvOrder, ImportStats, BATCH_SIZE } from './orders.constants';



@Injectable()
export class OrdersService {

    constructor(
        private readonly shardRouter: DatabaseService,


        @InjectDataSource('shard1')
        private readonly shard1: DataSource,

        @InjectDataSource('shard2')
        private readonly shard2: DataSource,

    ) { }


    // API to Fetch Orders of customer based on customerID
    async findAllByCustomer(customerId: string) {
        try {
            const dataSource = this.shardRouter.getDataSource(customerId);

            const repository = dataSource.getRepository(Order);

            const data = await repository.find({
                where: { customerId },
                order: { orderDate: 'DESC' },
            });

            return data
        } catch (error) {
            throw new BadRequestException(error)
        }
    }

    // API to fetch Order details based on CustomerID and OrderID
    async findOne(customerId: string, orderId: string) {
        try {
            const dataSource = this.shardRouter.getDataSource(customerId);

            const repository = dataSource.getRepository(Order);

            const order = await repository.findOne({
                where: {
                    orderId,
                    customerId,
                },
            });

            if (!order) {
                throw new NotFoundException('Order not found');
            }

            return order;
        } catch (error) {
            throw new BadRequestException(error)
        }
    }


    // API to fetch order by orderID
    async findOrderById(orderId: string) {
        try {
            // First search in shard1
            const orderFromShard1 =
                await this.shard1
                    .getRepository(Order)
                    .findOne({
                        where: { orderId },
                    });

            if (orderFromShard1) {
                return orderFromShard1;
            }

            // Search in shard2 only if not found in shard1
            const orderFromShard2 =
                await this.shard2
                    .getRepository(Order)
                    .findOne({
                        where: { orderId },
                    });

            if (orderFromShard2) {
                return orderFromShard2;
            }

            throw new NotFoundException(
                `Order with ID ${orderId} not found`,
            );
        } catch (error) {
            throw new BadRequestException(error)
        }
    }


    //API to import Ordersdata from csv file.
    async importOrders(path: string) {
        try {
            const buffers: Record<ShardName, Partial<Order>[]> = {
                shard1: [],
                shard2: [],
            };

            const stats: ImportStats = {
                processed: 0,
                inserted: 0,
                skipped: 0,
                rejected: 0,
            };

            const repositories = {
                shard1: this.shard1.getRepository(Order),
                shard2: this.shard2.getRepository(Order),
            };

            let rowNumber = 1;

            const flushBatch = async (shardName: any) => {

                const batch = buffers[shardName];

                if (batch.length === 0) return;

                const result = await repositories[shardName]
                    .createQueryBuilder()
                    .insert()
                    .into(Order)
                    .values(batch)
                    .orIgnore()
                    .returning(['order_id'])
                    .execute();

                const insertedCount = result.raw.length;

                stats.inserted += insertedCount;
                stats.skipped += batch.length - insertedCount;

                console.log(
                    `${shardName}: inserted ${insertedCount}, skipped ${batch.length - insertedCount}`,
                );

                buffers[shardName] = [];
            };

            const stream = createReadStream(path).pipe(
                csv({
                    strict: true,
                }),
            );

            for await (const rawRow of stream) {
                rowNumber++;
                stats.processed++;

                const row = rawRow as CsvOrder;

                const validationError = this.validateRow(row);

                if (validationError) {
                    stats.rejected++;

                    console.error(
                        `Row ${rowNumber} rejected: ${validationError}`,
                    );

                    continue;
                }

                const customerId = row.customer_id.trim();

                const order: Partial<Order> = {
                    orderId: row.order_id.trim(),
                    customerId,
                    orderDate: new Date(row.order_date),
                    orderAmount: row.order_amount.trim(),
                    status: row.status.trim(),
                };

                const shardName = this.shardRouter.getShardName(customerId);

                const targetShard =
                    shardName === 'shard1' ? 'shard1' : 'shard2';

                buffers[targetShard].push(order);

                if (buffers[targetShard].length >= BATCH_SIZE) {
                    await flushBatch(targetShard);
                }

                if (stats.processed % 1000 === 0) {
                    console.log(
                        `Processed ${stats.processed} rows`,
                    );
                }
            }

            await flushBatch('shard1');
            await flushBatch('shard2');

            console.log('\nMigration completed.');
            console.table(stats);

            return ({
                totalProcessed: stats.processed,
                totalInserted: stats.inserted,
                totalSkipped: stats.skipped,
                totalRejected: stats.rejected,
            });

        } catch (error) {
            console.log(error)
            throw new BadRequestException(error)
        }

    }


    // Validating the rows
    validateRow(row: CsvOrder): string | null {
        if (!row.order_id?.trim()) {
            return 'Missing order_id';
        }

        if (!row.customer_id?.trim()) {
            return 'Missing customer_id';
        }

        if (row.order_id.trim().length > 100) {
            return 'order_id exceeds 100 characters';
        }

        if (row.customer_id.trim().length > 100) {
            return 'customer_id exceeds 100 characters';
        }

        if (!row.order_date?.trim()) {
            return 'Missing order_date';
        }

        const date = new Date(row.order_date);

        if (Number.isNaN(date.getTime())) {
            return 'Invalid order_date';
        }

        // NUMERIC(12,2): maximum 10 integer digits and 2 decimals.
        if (!/^\d{1,10}(\.\d{1,2})?$/.test(row.order_amount?.trim() ?? '')) {
            return 'Invalid order_amount';
        }

        if (!row.status?.trim() || row.status.trim().length > 30) {
            return 'Invalid status';
        }

        return null;
    }


}
