import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // The articles are read from their files while the site runs, not only while it is built
  outputFileTracingIncludes: { '/**': ['./content/blog/*.md'] },
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
};

export default nextConfig;
