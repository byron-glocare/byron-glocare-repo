/**
 * 운영 사이트 주소와 검색에 내는 공개 화면(KAN-118).
 *   sitemap.ts · robots.ts · 화면별 제목 · next.config.ts 가 함께 쓴다.
 *   앞에 www 가 없는 주소는 Vercel 이 www 로 넘기므로 대표 주소는 www.
 */
export const SITE_HOST = "www.youstudyinkorea.com";
export const SITE_ORIGIN = `https://${SITE_HOST}`;

/** 사이트맵에 내는 고정 화면. 로그인 · 학생/센터 · 정보 입력 링크는 넣지 않는다 */
export const SEARCH_PATHS = [
  "/",
  "/about",
  "/universities",
  "/centers",
  "/cases",
  "/service",
  "/apply",
  "/terms",
  "/privacy",
  "/refund",
] as const;

/** 본문 → 검색 결과 설명 한 줄. 줄바꿈 · 겹친 빈칸을 줄이고 max 글자에서 자른다 */
export function excerpt(text: string, max = 150): string {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length > max ? `${line.slice(0, max - 1).trimEnd()}…` : line;
}
