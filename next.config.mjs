/** @type {import('next').NextConfig} */
const nextConfig = { 
  images: { 
    formats: ['image/avif', 'image/webp'] 
  },
  
  // /favicon.ico on the Simpli Ecoware website: its own icon, not
  // Shakti Foods' (public/favicon.ico).
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/favicon.ico",
          has: [{ type: "host", value: "(www\\.)?simpliecoware\\.(com|vercel\\.app)" }],
          destination: "/icons/ecoware-favicon.ico"
        },
        // united5investment.com (public/united5/): files the middleware does
        // not see.
        ...["/favicon.ico", "/robots.txt", "/sitemap.xml"].map((source) => ({
          source,
          has: [{ type: "host", value: "united5investment\\.com" }],
          destination: `/united5${source}`
        }))
      ]
    };
  },

  // The company site is also reachable at /united5/ on the store and preview
  // addresses (for checking); keep that copy out of search results.
  async headers() {
    return [
      {
        source: "/united5/:path*",
        missing: [{ type: "host", value: "united5investment\\.com" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex" }]
      }
    ];
  },

  experimental: {
    serverActions: {
      bodySizeLimit: "10mb"
    }
  }
};

export default nextConfig;