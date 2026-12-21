import type { NextConfig } from "next";
import {contentSecurityPolicy,securityHeaders} from "./src/lib/server/security-headers";

const nextConfig: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  // Match the explicitly configured development origin (also used by isolated QA).
  ...(process.env.APP_ORIGIN?{allowedDevOrigins:[new URL(process.env.APP_ORIGIN).hostname]}:{}),
  async headers() {
    const secure = process.env.APP_ORIGIN?.startsWith('https://') || false;
    return [{source: '/:path*', headers: [
      ...securityHeaders,
      {key: 'Content-Security-Policy', value: contentSecurityPolicy({secure, speechRegion: process.env.AZURE_SPEECH_REGION,youtube:true})},
      ...(secure ? [{key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains'}] : []),
    ]}];
  },
  distDir: process.env.SUPERWEB_DIST_DIR || '.next',
  serverExternalPackages: ['better-sqlite3'],
  // Local speech runtime and learner DB stay beside the checkout, never in a bundle.
  outputFileTracingExcludes: {'/*': ['./.cache/**/*', './local.db*', './storage/**/*']},
  experimental: {
    agentUpgrade: 'security',
  },
};

export default nextConfig;
