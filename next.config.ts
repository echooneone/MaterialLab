import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // 让 standalone 打包时把 Prisma 的 schema 与所有平台的 query engine 都带上
  // （否则 Windows 上 build → Linux 服务器跑会缺 linux 引擎，导致 500）
  outputFileTracingIncludes: {
    "/*": [
      "./prisma/**/*",
      "./node_modules/.prisma/client/**/*",
      "./node_modules/@prisma/client/**/*",
    ],
  },
  // Allow LAN devices to access the dev server's internal resources
  // (HMR, /__nextjs_font/*, /_next/* etc.). Add your machine's LAN IP(s)
  // and any other dev hostnames you use.
  allowedDevOrigins: [
    "192.168.12.45",
    "192.168.*.*",
    "10.*.*.*",
    "172.16.*.*",
    "172.17.*.*",
    "172.18.*.*",
    "172.19.*.*",
    "172.2*.*.*",
    "172.30.*.*",
    "172.31.*.*",
  ],
};

export default nextConfig;
