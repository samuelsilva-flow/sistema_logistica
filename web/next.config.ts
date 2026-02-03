import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: '/pages',
        destination: '/',
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'https://localhost:3000/api/:path*',
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET,POST,PUT,DELETE,OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization' },
        ],
      },
    ];
  },
  // server: {
  //   https: {
  //     key: './localhost-key.pem',
  //     cert: './localhost.pem',
  //   }
  // },
  pageExtensions: ['js', 'jsx', 'ts', 'tsx'],
  reactCompiler: true,
  reactStrictMode: true,
  devIndicators: false,

  output: 'standalone',

  // experimental: {

  //   serverComponentsExternalPackages: ['@prisma/client', 'sharp']
    
  //   // @ts-ignore - allowedDevOrigins existe em runtime, mas não na tipagem ainda
  //   allowedDevOrigins: [
  //     "https://chromatophoric-dashingly-laci.ngrok-free.dev",
  //     "http://chromatophoric-dashingly-laci.ngrok-free.dev",
  //   ],
  // },
};

export default nextConfig;