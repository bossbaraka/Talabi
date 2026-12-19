import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { ConsoleLogger, type LoggerService } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from '../app.module';
import type { AppConfig } from '../config/environment';
import { configureHttpApp } from './configure-http';

function publicDirectory(): string {
  const candidates = [
    resolve(process.cwd(), 'public'),
    resolve(process.cwd(), '../../public'),
    resolve(__dirname, '../../public'),
    resolve(__dirname, '../../../../public'),
  ];
  const directory = candidates.find((candidate) => existsSync(resolve(candidate, 'index.html')));
  if (!directory) throw new Error('Prototype static directory is not available');
  return directory;
}

export async function createApplication(
  config: AppConfig,
  logger: LoggerService | false = new ConsoleLogger({ json: true }),
): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule.register(config), {
    bodyParser: false,
    logger,
  });
  configureHttpApp(app, config);
  app.useStaticAssets(publicDirectory(), { prefix: '/prototype' });
  app.enableShutdownHooks();
  return app;
}
