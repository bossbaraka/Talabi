import { z } from 'zod';

const environmentSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    DATABASE_URL: z.string().url().optional(),
    DATABASE_SSLMODE: z.enum(['disable', 'require', 'verify-full']).optional(),
    CORS_ORIGINS: z.string().default(''),
    ENABLE_DEMO_ENDPOINTS: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
    HTTP_BODY_LIMIT_BYTES: z.coerce.number().int().min(1024).max(1_048_576).default(65536),
  })
  .superRefine((value, context) => {
    if (value.DATABASE_URL) {
      const protocol = new URL(value.DATABASE_URL).protocol;
      if (protocol !== 'postgres:' && protocol !== 'postgresql:') {
        context.addIssue({
          code: 'custom',
          path: ['DATABASE_URL'],
          message: 'must use PostgreSQL',
        });
      }
    }
    if (value.NODE_ENV === 'production' && !value.DATABASE_URL) {
      context.addIssue({
        code: 'custom',
        path: ['DATABASE_URL'],
        message: 'is required in production',
      });
    }
    if (
      value.NODE_ENV === 'production' &&
      value.DATABASE_URL &&
      (!value.DATABASE_SSLMODE || value.DATABASE_SSLMODE === 'disable')
    ) {
      context.addIssue({
        code: 'custom',
        path: ['DATABASE_SSLMODE'],
        message: 'must enable TLS in production',
      });
    }
    if (value.NODE_ENV === 'production' && value.ENABLE_DEMO_ENDPOINTS) {
      context.addIssue({
        code: 'custom',
        path: ['ENABLE_DEMO_ENDPOINTS'],
        message: 'cannot be enabled in production',
      });
    }
  });

export type AppConfig = Readonly<{
  nodeEnv: 'development' | 'test' | 'production';
  port: number;
  databaseUrl?: string;
  databaseSslMode: 'disable' | 'require' | 'verify-full';
  corsOrigins: readonly string[];
  demoEndpointsEnabled: boolean;
  bodyLimitBytes: number;
}>;

export class EnvironmentConfigurationError extends Error {
  constructor(readonly fields: readonly string[]) {
    super(`Invalid application configuration: ${fields.join(', ')}`);
    this.name = 'EnvironmentConfigurationError';
  }
}

export function loadConfig(input: NodeJS.ProcessEnv): AppConfig {
  const parsed = environmentSchema.safeParse(input);
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((issue) => issue.path.join('.')))].filter(
      Boolean,
    );
    throw new EnvironmentConfigurationError(fields);
  }

  const origins = parsed.data.CORS_ORIGINS.split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  for (const origin of origins) {
    try {
      const parsedOrigin = new URL(origin);
      if (!['http:', 'https:'].includes(parsedOrigin.protocol) || parsedOrigin.origin !== origin) {
        throw new Error();
      }
    } catch {
      throw new EnvironmentConfigurationError(['CORS_ORIGINS']);
    }
  }

  return Object.freeze({
    nodeEnv: parsed.data.NODE_ENV,
    port: parsed.data.PORT,
    databaseUrl: parsed.data.DATABASE_URL,
    databaseSslMode: parsed.data.DATABASE_SSLMODE ?? 'disable',
    corsOrigins: Object.freeze([...new Set(origins)]),
    demoEndpointsEnabled: parsed.data.ENABLE_DEMO_ENDPOINTS,
    bodyLimitBytes: parsed.data.HTTP_BODY_LIMIT_BYTES,
  });
}
