import 'dotenv/config';
import 'reflect-metadata';
import { ConsoleLogger } from '@nestjs/common';
import { createApplication } from './http/application';
import { EnvironmentConfigurationError, loadConfig } from './config/environment';

async function bootstrap(): Promise<void> {
  const config = loadConfig(process.env);
  const logger = config.nodeEnv === 'test' ? false : new ConsoleLogger({ json: true });
  const app = await createApplication(config, logger);
  await app.listen(config.port, '0.0.0.0');
}

void bootstrap().catch((error: unknown) => {
  const fields = error instanceof EnvironmentConfigurationError ? error.fields : undefined;
  const errorType = error instanceof Error ? error.name : 'UnknownError';
  process.stderr.write(
    `${JSON.stringify({ event: 'application.startup_failed', errorType, fields })}\n`,
  );
  process.exitCode = 1;
});
