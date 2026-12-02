import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'gr93wgfytck2.compat.objectstorage.sa-saopaulo-1.oraclecloud.com',
        pathname: '/sneaker-images/**',
      },
    ],
  },
};

export default nextConfig;