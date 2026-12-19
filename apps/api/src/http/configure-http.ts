import { randomUUID } from 'node:crypto';
import { ConsoleLogger, Logger, ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import express, { type RequestHandler } from 'express';
import helmet from 'helmet';
import type { AppConfig } from '../config/environment';
import { ProblemDetailsFilter } from './problem-details.filter';

const requestIds: RequestHandler = (_request, response, next) => {
  const requestId = randomUUID();
  response.locals.requestId = requestId;
  response.setHeader('x-request-id', requestId);
  next();
};

function requestLogger(enabled: boolean): RequestHandler {
  const logger = new Logger('HttpRequest');
  return (request, response, next) => {
    const startedAt = process.hrtime.bigint();
    response.on('finish', () => {
      if (!enabled) return;
      const elapsedMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
      logger.log(
        JSON.stringify({
          event: 'http.request.completed',
          requestId: response.locals.requestId,
          method: request.method,
          status: response.statusCode,
          durationMs: Math.round(elapsedMs * 100) / 100,
        }),
      );
    });
    next();
  };
}

export function configureHttpApp(app: NestExpressApplication, config: AppConfig): void {
  app.use(helmet());
  app.use(requestIds);
  app.use(requestLogger(config.nodeEnv !== 'test'));
  app.use(express.json({ limit: config.bodyLimitBytes, strict: true, type: 'application/json' }));

  if (config.corsOrigins.length > 0) {
    app.enableCors({
      origin: [...config.corsOrigins],
      credentials: false,
      optionsSuccessStatus: 204,
    });
  }

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      forbidUnknownValues: true,
      validationError: { target: false, value: false },
    }),
  );
  app.useGlobalFilters(new ProblemDetailsFilter());
}

export async function createApplication(options: {
  config: AppConfig;
  logger?: false | ConsoleLogger;
}): Promise<NestExpressApplication> {
  const { NestFactory } = await import('@nestjs/core');
  const { AppModule } = await import('../app.module');
  const logger = options.logger ?? new ConsoleLogger({ json: true });
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
    logger,
  });
  configureHttpApp(app, options.config);
  return app;
}
