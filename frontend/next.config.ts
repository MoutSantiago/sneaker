import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'objectstorage.sa-saopaulo-1.oraclecloud.com',
        pathname: '/n/gr93wgfytck2/b/sneaker-images/**',
      },
    ],
  },
  // En desarrollo reenvía las peticiones a /api/* al backend (puerto 8000)
  // para que frontend y backend compartan el mismo origen y las cookies
  // (refresh_token con sameSite: strict) se envíen correctamente.
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:8000/:path*',
      },
    ];
  },
};

export default nextConfig;