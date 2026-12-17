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
      // The Industries section was removed. Its index and detail addresses now go to the home
      // page rather than a dead end, for old links and search results.
      { source: "/industries", destination: "/", permanent: true },
      { source: "/industries/:slug", destination: "/", permanent: true },
      // The Resources section was removed. The Code of Conduct, its one published document, is now
      // the whole of that menu entry, so the old address goes straight to the policy it listed
      // rather than the home page or a dead end.
      { source: "/resources", destination: "/code-of-conduct", permanent: true },
    ];
  },
};

export default nextConfig;
