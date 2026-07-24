import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Pinned to the workspace root, not to apps/web: npm hoists `next` into the
  // monorepo's node_modules, so Turbopack must be able to see it from here.
  // Left unpinned it walks up until it finds any lockfile — which on this
  // machine meant a stray one in $HOME.
  turbopack: {
    root: path.resolve(process.cwd(), '..', '..'),
  },
  images: {
    // Avatars are served by GitHub. An unregistered remote host fails at
    // runtime rather than at build time, so this line is load-bearing.
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
        pathname: '/u/**',
      },
    ],
  },
};

export default nextConfig;
