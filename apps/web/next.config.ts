import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@pp/engine'],
  reactStrictMode: true,
};

export default nextConfig;
