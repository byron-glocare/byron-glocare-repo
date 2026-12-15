import type { MetadataRoute } from "next";

import { SITE_ORIGIN } from "@/lib/site";

// 로그인 · 정보 입력 링크 화면은 여기서 막지 않는다. 막으면 검색엔진이 noindex 표시를 읽지 못한다
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/auth/"] },
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
  };
}
