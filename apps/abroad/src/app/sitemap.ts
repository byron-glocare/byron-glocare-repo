import type { MetadataRoute } from "next";

import { PRODUCT_LIST } from "@/lib/products";
import { SEARCH_PATHS, SITE_ORIGIN } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

// 어드민에서 대학을 공개/비공개로 바꾸면 바로 반영되게 요청마다 읽는다
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = await createClient();
  const { data: universities, error } = await supabase
    .from("universities")
    .select("id")
    .eq("active", true)
    .order("id");
  if (error) console.error("[sitemap] universities", error.code);

  return [
    ...SEARCH_PATHS,
    ...PRODUCT_LIST.map((p) => `/service/${p.slug}`),
    ...(universities ?? []).map((u) => `/universities/${u.id}`),
  ].map((path) => ({ url: SITE_ORIGIN + path }));
}
