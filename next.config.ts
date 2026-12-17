import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";
import { securityHeaders } from "./src/lib/infra/security-headers";

/** Only the production deployment may be indexed (see src/lib/seo.ts). */
const indexable =
  process.env.SEO_ALLOW_INDEXING === "1" ||
  (process.env.VERCEL_ENV ? process.env.VERCEL_ENV === "production" : process.env.NODE_ENV === "production");

const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders(process.env) },
      // The signed-in app and the API never belong in search results, even if linked to.
      { source: "/dashboard/:path*", headers: noindex },
      { source: "/api/:path*", headers: noindex },
      // Previews and staging: nothing is indexed, including files and images.
      ...(indexable ? [] : [{ source: "/:path*", headers: noindex }]),
    ];
  },
};

// Source maps go to Sentry only when SENTRY_AUTH_TOKEN is set (production builds).
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  telemetry: false,
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN, deleteSourcemapsAfterUpload: true },
});
