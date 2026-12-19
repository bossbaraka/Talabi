import type { NextConfig } from 'next';

const configuredApiOrigin = process.env.TALABI_API_ORIGIN;
if (process.env.NODE_ENV === 'production' && !configuredApiOrigin) {
  throw new Error('TALABI_API_ORIGIN must be set for a production build');
}

let apiOrigin: string;
try {
  const parsedOrigin = new URL(configuredApiOrigin ?? 'http://127.0.0.1:3001');
  if (
    !['http:', 'https:'].includes(parsedOrigin.protocol) ||
    parsedOrigin.username ||
    parsedOrigin.password ||
    parsedOrigin.search ||
    parsedOrigin.hash ||
    (parsedOrigin.pathname !== '' && parsedOrigin.pathname !== '/')
  ) {
    throw new Error('Unsupported origin');
  }
  apiOrigin = parsedOrigin.origin;
} catch {
  throw new Error('TALABI_API_ORIGIN must be an HTTP(S) origin without credentials or a path');
}

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  allowedDevOrigins: ['*.e2b.app'],
  async rewrites() {
    return [
      { source: '/backend/:path*', destination: `${apiOrigin}/:path*` },
      { source: '/prototype', destination: `${apiOrigin}/prototype/` },
      { source: '/prototype/:path*', destination: `${apiOrigin}/prototype/:path*` },
      { source: '/demo/:path*', destination: `${apiOrigin}/demo/:path*` },
      { source: '/health/:path*', destination: `${apiOrigin}/health/:path*` },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
