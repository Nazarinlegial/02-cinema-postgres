import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(error: HttpException, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const body = error.getResponse();
    const message =
      typeof body === 'string'
        ? body
        : 'message' in body
          ? body.message
          : error.message;
    const statusCode = error.getStatus();
    http.getResponse<Response>().status(statusCode).json({
      statusCode,
      message,
      path: http.getRequest<Request>().originalUrl,
    });
  }
}
