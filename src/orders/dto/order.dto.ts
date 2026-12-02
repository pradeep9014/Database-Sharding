
import {
    IsString,
    IsNotEmpty,
    IsNumberString,
    IsDateString,
    IsIn,
    IsUUID,
} from 'class-validator';
import { OmitType, PartialType } from '@nestjs/mapped-types';

export class CreateOrderDto {

    @IsString()
    @IsNotEmpty()
    customerId: string;

    @IsDateString()
    orderDate: string;

    @IsNumberString()
    orderAmount: string;

    @IsString()
    @IsIn(['pending', 'processing', 'completed', 'cancelled'])
    status: string;
}


export class UpdateOrderDto extends PartialType(
    OmitType(CreateOrderDto, ['customerId'] as const)
) { }


export class FindOrderById {

    @IsUUID()
    @IsNotEmpty()
    id: string
}


export class FindOneOrder {

    @IsNotEmpty()
    @IsUUID()
    customerId: string

    @IsUUID()
    @IsNotEmpty()
    orderId: string
}