// Day 25: robots — public pages (home, doctors, API docs) are open
// to crawlers; private and transactional areas (admin, dashboard,
// profile, booking, auth, API routes) are kept out of search results.
// The sitemap line needs an absolute URL, so it is only emitted once
// NEXT_PUBLIC_SITE_URL is set; crawlers still find /sitemap.xml by
// convention until then.
import { SITE_URL } from "@/lib/seo";

export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/doctors", "/api-docs"],
        disallow: [
          "/admin",
          "/dashboard",
          "/profile",
          "/appointments",
          "/login",
          "/register",
          "/api/",
        ],
      },
    ],
    ...(SITE_URL ? { sitemap: SITE_URL + "/sitemap.xml" } : {}),
  };
}
