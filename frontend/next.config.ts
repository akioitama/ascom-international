import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/businesses/road-safety", destination: "/businesses/safety", permanent: true },
      { source: "/businesses/fire-safety", destination: "/businesses/safety", permanent: true },
      // Projects are browsed on the Projects page, in place. Individual project pages no longer
      // exist, so an old or bookmarked project address goes to the Projects page rather than a
      // dead end; the project's photographs are shown on its card there and on its business page.
      { source: "/projects/:slug", destination: "/projects", permanent: true },
    ];
  },
};

export default nextConfig;
