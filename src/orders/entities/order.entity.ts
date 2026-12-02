import { Entity, PrimaryColumn, Column, Index, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('orders')
@Index(['customerId'])
@Index(["orderId"])
export class Order {
  @PrimaryColumn('uuid', {
    name: 'order_id',
  })
  orderId: string;

  @Column('uuid', {
    name: 'customer_id',
  })
  customerId: string;

  @Column({
    name: 'order_date',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  orderDate: Date;

  @Column({
    name: 'order_amount',
    type: 'decimal',
    precision: 12,
    scale: 2,
  })
  orderAmount: string;

  @Column({
    type: 'varchar',
    length: 30,
  })
  status: string;


  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date
}
