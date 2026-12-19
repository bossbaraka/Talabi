import { Inject, Injectable, Logger, Module, OnApplicationShutdown } from '@nestjs/common';
import { Pool, type PoolConfig } from 'pg';
import { APP_CONFIG, ConfigModule } from '../config/config.module';
import type { AppConfig } from '../config/environment';

export const DATABASE_POOL = Symbol('DATABASE_POOL');

function poolConfig(config: AppConfig): PoolConfig | null {
  if (!config.databaseUrl) return null;
  const ssl: PoolConfig['ssl'] =
    config.databaseSslMode === 'disable'
      ? false
      : { rejectUnauthorized: config.databaseSslMode === 'verify-full' };

  return {
    connectionString: config.databaseUrl,
    ssl,
    max: 10,
    connectionTimeoutMillis: 3000,
    query_timeout: 5000,
    idleTimeoutMillis: 30000,
    application_name: 'talabi-api',
  };
}

@Injectable()
export class DatabaseService implements OnApplicationShutdown {
  private readonly logger = new Logger(DatabaseService.name);

  constructor(@Inject(DATABASE_POOL) private readonly pool: Pool | null) {
    this.pool?.on('error', (error: Error) => {
      this.logger.error(
        JSON.stringify({ event: 'postgres.idle_client_error', errorType: error.name }),
      );
    });
  }

  async check(): Promise<'up' | 'down' | 'not_configured'> {
    if (!this.pool) return 'not_configured';
    try {
      await this.pool.query('SELECT 1');
      return 'up';
    } catch {
      return 'down';
    }
  }

  async onApplicationShutdown(): Promise<void> {
    await this.pool?.end();
  }
}

@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: DATABASE_POOL,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => {
        const options = poolConfig(config);
        return options ? new Pool(options) : null;
      },
    },
    DatabaseService,
  ],
  exports: [DatabaseService],
})
export class DatabaseModule {}
