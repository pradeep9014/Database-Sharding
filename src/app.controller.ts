import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) { }

  @Get()
  checkHealth() {
    return {
      status: 'UP',
      message: 'Server is running successfully',
      timestamp: new Date().toISOString(),
    };
  }
}
