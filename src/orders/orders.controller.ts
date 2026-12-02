import { BadRequestException, Body, Controller, Get, Param, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { CreateOrderDto, FindOneOrder, FindOrderById } from './dto/order.dto';
import { join } from 'path';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { randomUUID } from 'crypto';
import { existsSync, mkdirSync } from 'fs';


const uploadDirectory = join(process.cwd(), 'uploads', 'csv');
if (!existsSync(uploadDirectory)) {
  mkdirSync(uploadDirectory, { recursive: true });
}

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) { }


  @Post("upload-order")
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: uploadDirectory,
      filename: (_req, _file, callback) => {
        callback(null, `${randomUUID()}.csv`);
      },
    }), limits: {
      fileSize: 100 * 1024 * 1024, // 100 MB
      files: 1,
    },
    fileFilter: (_req, file, callback) => {
      if (!file.originalname.toLowerCase().endsWith('.csv')) {
        return callback(
          new BadRequestException('Only CSV files are allowed'),
          false,
        );
      }

      callback(null, true);
    }
  }))
  importOrders(@UploadedFile() file: Express.Multer.File) {
    return this.ordersService.importOrders(file.path)
  }

  @Get(":id")
  findOrderById(@Param() data: FindOrderById) {
    return this.ordersService.findOrderById(data.id)
  }

  @Get('customer/:id')
  findAllByCustomer(@Param() data: FindOrderById) {
    return this.ordersService.findAllByCustomer(data.id);
  }

  @Get('customer/:customerId/:orderId')
  findOne(
    @Param() data: FindOneOrder
  ) {
    return this.ordersService.findOne(data.customerId, data.orderId);
  }


}
