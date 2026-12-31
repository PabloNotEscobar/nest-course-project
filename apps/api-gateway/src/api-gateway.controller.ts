import { All, Controller, Req, Res } from '@nestjs/common';
import { Request, Response } from 'express';
import { GatewayProxyService } from './gateway-proxy.service';

@Controller()
export class ApiGatewayController {
  constructor(
    private readonly gatewayProxy: GatewayProxyService,
  ) {}

  @All(['auth', 'auth/*'])
  proxyAuth(@Req() req: Request, @Res() res: Response) {
    return this.gatewayProxy.forward(
      req,
      res,
      process.env.AUTH_SERVICE_URL || 'http://localhost:3003',
    );
  }

  @All([
    'employees',
    'employees/*',
    'departments',
    'departments/*',
  ])
  proxyEmployees(@Req() req: Request, @Res() res: Response) {
    return this.gatewayProxy.forward(
      req,
      res,
      process.env.EMPLOYEE_SERVICE_URL || 'http://localhost:3002',
    );
  }
  @All(['tasks', 'tasks/*'])
  proxyTasks(@Req() req: Request, @Res() res: Response) {
    return this.gatewayProxy.forward(
      req,
      res,
      process.env.TASK_SERVICE_URL || 'http://localhost:3004',
    );
  }

}


