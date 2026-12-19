import {
  Catch,
  HttpException,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';

const titles: Readonly<Record<number, string>> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  422: 'Unprocessable Content',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
  503: 'Service Unavailable',
};

function errorCode(status: number): string {
  const names: Readonly<Record<number, string>> = {
    400: 'bad_request',
    401: 'unauthorized',
    403: 'forbidden',
    404: 'not_found',
    409: 'conflict',
    422: 'unprocessable_content',
    429: 'rate_limited',
    500: 'internal_error',
    503: 'service_unavailable',
  };
  return names[status] ?? (status >= 500 ? 'internal_error' : 'request_failed');
}

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const status = exception instanceof HttpException ? exception.getStatus() : 500;
    const requestId = response.getHeader('x-request-id');
    const safeRequestId = typeof requestId === 'string' ? requestId : 'unavailable';

    if (status >= 500) {
      const errorType = exception instanceof Error ? exception.name : 'UnknownError';
      this.logger.error(
        JSON.stringify({ event: 'http.unhandled_error', requestId: safeRequestId, errorType }),
      );
    }

    response
      .status(status)
      .type('application/problem+json')
      .json({
        type: `urn:talabi:problem:${errorCode(status)}`,
        title: titles[status] ?? (status >= 500 ? 'Internal Server Error' : 'Request Failed'),
        status,
        code: errorCode(status),
        requestId: safeRequestId,
      });
  }
}
