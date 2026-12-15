import type { Metadata } from "next";

import { getDict, type DictKey } from "@/lib/i18n";
import type { SEARCH_PATHS } from "@/lib/site";

/** 공개 화면의 제목 · 검색 결과 설명 · 대표 주소. 문구는 화면이 쓰는 사전 값을 그대로 쓴다 */
export async function pageMeta(
  path: (typeof SEARCH_PATHS)[number],
  title: DictKey,
  description?: DictKey
): Promise<Metadata> {
  const t = await getDict();
  return {
    title: `${t[title]} | GLOCARE`,
    // 설명이 없으면 루트 layout 의 사이트 설명을 쓴다
    ...(description ? { description: t[description] } : {}),
    alternates: { canonical: path },
  };
}
