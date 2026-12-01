// 직원 Claude(조회 연결 프로그램)가 읽는 어드민 링크 목록. 메뉴 이름과 주소뿐이라 로그인 없이 내준다
// (세션 검사 예외는 lib/supabase/session.ts). 내용은 사이드바 정의에서 바로 만든다(lib/staff-links.ts).

import type { NextRequest } from "next/server";
import { staffLinks } from "@/lib/staff-links";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  return Response.json(staffLinks(request.nextUrl.origin), {
    headers: { "Cache-Control": "public, max-age=300" },
  });
}
