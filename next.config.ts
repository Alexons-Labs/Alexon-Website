import type { NextConfig } from "next";

/**
 * Short links for print, bios and slides: alexon.in/web and so on. Temporary
 * (307) redirects, so a target can change later without browsers having
 * cached the old one.
 */
const SHORT_LINKS: Record<string, string> = {
  "/ai": "/solutions/artificial-intelligence",
  "/web": "/solutions/software-digital-products",
  "/apps": "/solutions/software-digital-products",
  "/automation": "/solutions/automation",
  "/labs": "/solutions/experimentation",
  "/video": "/solutions/video-editing",
  "/start": "/contact",
  "/hello": "/contact",
  "/jobs": "/careers",
  "/blog": "/insights",
  "/rss": "/insights/rss.xml",
  "/whatsapp": "https://wa.me/918122034711",
};

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  async redirects() {
    return Object.entries(SHORT_LINKS).map(([source, destination]) => ({
      source,
      destination,
      permanent: false,
    }));
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
