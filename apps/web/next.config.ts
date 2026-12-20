import type { NextConfig } from "next";
import { resolveInternalApiUrl } from "./src/core/utils/internal-api-url";

const nextConfig: NextConfig = {
  output:
    process.platform === "win32" && process.env.NEXT_STANDALONE !== "true"
      ? undefined
      : "standalone",
  transpilePackages: ["@atrium/shared"],
  images: {
    unoptimized: true,
  },
  async rewrites() {
    if (process.env.NODE_ENV !== "development") return [];
    const apiUrl = resolveInternalApiUrl(process.env);
    return [{ source: "/api/:path*", destination: `${apiUrl}/api/:path*` }];
  },
};

export default nextConfig;
