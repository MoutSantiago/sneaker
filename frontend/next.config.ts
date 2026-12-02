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
};

export default nextConfig;