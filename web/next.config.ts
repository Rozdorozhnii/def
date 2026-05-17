import createNextIntlPlugin from "next-intl/plugin";
import type { NextConfig } from "next";
import path from "path";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

function mediaRemotePatterns(): NextConfig["images"] {
  const mediaHost = process.env.NEXT_PUBLIC_MEDIA_HOST;
  if (!mediaHost) return {};
  try {
    const { protocol, hostname, port } = new URL(mediaHost);
    return {
      remotePatterns: [
        {
          protocol: protocol.replace(":", "") as "https" | "http",
          hostname,
          ...(port ? { port } : {}),
        },
      ],
    };
  } catch {
    return {};
  }
}

const nextConfig: NextConfig = {
  output: "standalone",
  images: mediaRemotePatterns(),
  webpack(config) {
    config.resolve.alias = {
      ...config.resolve.alias,
      "@contracts": path.resolve(__dirname, "../packages/contracts/src"),
    };
    return config;
  },
};

export default withNextIntl(nextConfig);
