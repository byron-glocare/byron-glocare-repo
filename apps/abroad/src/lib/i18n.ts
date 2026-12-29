/**
 * 한/베 dictionary 기반 i18n.
 * cookie 'locale' 또는 ?lang=vi 쿼리로 결정. 기본은 vi (베트남어).
 */

export type Locale = "ko" | "vi";
export const DEFAULT_LOCALE: Locale = "vi";
export const LOCALES: Locale[] = ["ko", "vi"];

const koDict = {
    "lang.vi": "Tiếng Việt",
    "lang.ko": "한국어",

    // 외부 어드민(유학센터) chrome
    "center.brand": "GLOCARE 센터",
    "center.nav.overview": "대시보드",
    "center.nav.students": "학생",
    "center.nav.admissions": "모집요강",
    "center.nav.visa": "비자 서류",
    "center.nav.invoices": "청구서",
    "center.logout": "로그아웃",

    "nav.cases": "취업 사례",
    "nav.applySection": "유학 신청",
    "nav.service": "서비스 · 요금",
    "nav.universities": "제휴 대학",
    "nav.recruiting": "엠버서더",
    "nav.centers": "협력 유학센터",
    "nav.about": "글로케어",
    "nav.student": "유학 지원 (학생)",
    "nav.student.short": "유학 지원",
    "nav.apply": "상담 신청 →",

    "hero.badge": "베트남 → 한국 · 취업 보장 유학",
    "hero.title.em": "한국 유학,",
    "hero.title.line2": "스스로 준비하세요.",
    "hero.subtitle":
      "대학 찾기부터 지원·서류 작성까지 — 한국 유학을 직접 시작하세요.",
    "hero.cta.student": "유학 지원 시작",
    "hero.cta.primary": "무료 상담 신청",
    "hero.cta.about": "글로케어 소개",
    "hero.stat.universities": "제휴 대학",
    "hero.stat.centers": "베트남 협력 센터",

    "section.cases.eyebrow": "취업 사례",
    "section.cases.title.prefix": "실제 ",
    "section.cases.title.em": "취업 성공",
    "section.cases.title.suffix": " 사례",
    "section.cases.desc":
      "글로케어 프로그램을 통해 한국 취업에 성공한 선배들의 이야기입니다.",

    "section.universities.eyebrow": "제휴 대학 / 학과",
    "section.universities.title.prefix": "취업 특화 ",
    "section.universities.title.em": "제휴 대학",
    "section.universities.title.suffix": "",
    "section.universities.desc":
      "취업 비자 지원, 현장실습, 취업 연계 프로그램이 검증된 대학·학과만 선별했습니다.",

    "section.centers.eyebrow": "협력 유학센터",
    "section.centers.title.prefix": "베트남 현지 ",
    "section.centers.title.em": "협력 센터",
    "section.centers.title.suffix": "",
    "section.centers.desc":
      "가까운 글로케어 협력 유학센터를 선택해 방문 상담을 진행하세요.",
    "section.centers.updating": "정보 준비 중입니다.",

    "footer.tagline":
      "외국인 취업 특화 한국 대학·학과 선별 및 베트남 현지 유학센터 연결 전문 기업",
    "footer.h.services": "서비스",
    "footer.h.company": "회사",
    "footer.h.contact": "문의",
    "footer.about": "글로케어 소개",
    "footer.partner": "파트너십 문의",
    "footer.copyright": "© 2025 글로케어(GloCare). All rights reserved.",
    "footer.k.phone": "전화",
    "footer.center": "관리자 센터",
    "footer.privacy": "개인정보처리방침",
    "footer.terms": "이용약관",
    "footer.refund": "취소·환불 규정",

    "biz.name": "상호명",
    "biz.ceo": "대표자명",
    "biz.no": "사업자등록번호",
    "biz.mailOrder": "통신판매업신고번호",
    "biz.tel": "유선전화번호",
    "biz.address": "사업장주소",
    "biz.preparing": "준비 중",

    "apply.title": "무료 상담 신청",
    "apply.description":
      "아래 정보를 입력하시면 담당자가 빠르게 연락드립니다.",
    "apply.field.name": "이름",
    "apply.field.phone": "연락처",
    "apply.field.email": "연락처 또는 이메일",
    "apply.field.age": "나이",
    "apply.field.dept": "관심 학과",
    "apply.field.center": "거주 지역",
    "apply.field.message": "문의 사항",
    "apply.field.recruiting": "리크루팅 프로그램 참여",
    "apply.submit": "상담 신청하기",
    "apply.success": "상담 신청이 정상 접수됐습니다. 곧 연락드리겠습니다.",


    "common.loading": "불러오는 중...",
    "common.error": "오류가 발생했습니다.",
    "common.required": "필수",
    "common.optional": "선택",
};

type DictShape = { readonly [K in keyof typeof koDict]: string };

const viDict: DictShape = {
    "lang.vi": "Tiếng Việt",
    "lang.ko": "한국어",

    // 외부 어드민(유학센터) chrome
    "center.brand": "GLOCARE Center",
    "center.nav.overview": "Tổng quan",
    "center.nav.students": "Sinh viên",
    "center.nav.admissions": "Tuyển sinh",
    "center.nav.visa": "Giấy tờ visa",
    "center.nav.invoices": "Hóa đơn",
    "center.logout": "Đăng xuất",

    "nav.cases": "Câu chuyện thành công",
    "nav.applySection": "Đăng ký du học",
    "nav.service": "Dịch vụ & bảng giá",
    "nav.universities": "Trường ĐH liên kết",
    "nav.recruiting": "Đại sứ",
    "nav.centers": "Trung tâm du học",
    "nav.about": "Về GLOCARE",
    "nav.student": "Du học (Sinh viên)",
    "nav.student.short": "Đăng ký du học",
    "nav.apply": "Đăng ký tư vấn →",

    "hero.badge": "Việt Nam → Hàn Quốc · Du học có việc làm đảm bảo",
    "hero.title.em": "Du học Hàn Quốc,",
    "hero.title.line2": "tự mình chuẩn bị.",
    "hero.subtitle":
      "Từ tìm trường đến đăng ký & soạn hồ sơ — bắt đầu du học Hàn Quốc ngay hôm nay.",
    "hero.cta.student": "Bắt đầu đăng ký du học",
    "hero.cta.primary": "Đăng ký tư vấn miễn phí",
    "hero.cta.about": "Giới thiệu GLOCARE",
    "hero.stat.universities": "Trường đại học liên kết",
    "hero.stat.centers": "Trung tâm tại Việt Nam",

    "section.cases.eyebrow": "Câu chuyện thành công",
    "section.cases.title.prefix": "BẠN LÀM VIỆC - ",
    "section.cases.title.em": "GLOCARE ĐỒNG HÀNH",
    "section.cases.title.suffix": "",
    "section.cases.desc":
      "Câu chuyện của những du học sinh đã tìm được việc làm tại Hàn Quốc qua chương trình GLOCARE.",

    "section.universities.eyebrow": "Trường ĐH & Ngành học",
    "section.universities.title.prefix": "Trường đại học ",
    "section.universities.title.em": "chuyên về việc làm",
    "section.universities.title.suffix": "",
    "section.universities.desc":
      "Chỉ những trường có hỗ trợ visa lao động, thực tập thực tế và chương trình kết nối việc làm đã được kiểm chứng.",

    "section.centers.eyebrow": "Trung tâm đối tác",
    "section.centers.title.prefix": "Trung tâm du học ",
    "section.centers.title.em": "đối tác tại Việt Nam",
    "section.centers.title.suffix": "",
    "section.centers.desc":
      "Hãy chọn trung tâm GLOCARE gần bạn nhất để được tư vấn trực tiếp.",
    "section.centers.updating": "Đang cập nhật.",

    "footer.tagline":
      "Chuyên kết nối các trường đại học Hàn Quốc chuyên về việc làm cho người nước ngoài với các trung tâm du học tại Việt Nam.",
    "footer.h.services": "Dịch vụ",
    "footer.h.company": "Công ty",
    "footer.h.contact": "Liên hệ",
    "footer.about": "Giới thiệu GLOCARE",
    "footer.partner": "Hợp tác đối tác",
    "footer.copyright": "© 2025 GLOCARE. Bảo lưu mọi quyền.",
    "footer.k.phone": "Điện thoại",
    "footer.center": "Trung tâm quản trị",
    "footer.privacy": "Chính sách bảo mật",
    "footer.terms": "Điều khoản sử dụng",
    "footer.refund": "Chính sách hủy & hoàn tiền",

    // 사업자 정보는 전자상거래법 고지이자 카드사 심사 항목이라
    // 베트남어 화면에서도 한국어 원문 라벨을 함께 보여준다.
    "biz.name": "Tên doanh nghiệp (상호명)",
    "biz.ceo": "Người đại diện (대표자명)",
    "biz.no": "Mã số doanh nghiệp (사업자등록번호)",
    "biz.mailOrder": "Số đăng ký bán hàng qua mạng (통신판매업신고번호)",
    "biz.tel": "Điện thoại cố định (유선전화번호)",
    "biz.address": "Địa chỉ trụ sở (사업장주소)",
    "biz.preparing": "Đang chuẩn bị",

    "apply.title": "Đăng ký tư vấn miễn phí",
    "apply.description":
      "Điền thông tin bên dưới — nhân viên tư vấn sẽ liên hệ bạn sớm nhất.",
    "apply.field.name": "Họ và tên",
    "apply.field.phone": "Số điện thoại",
    "apply.field.email": "Điện thoại hoặc Email",
    "apply.field.age": "Tuổi",
    "apply.field.dept": "Ngành học quan tâm",
    "apply.field.center": "Tỉnh / Thành phố cư trú",
    "apply.field.message": "Câu hỏi / Yêu cầu",
    "apply.field.recruiting": "Tham gia chương trình giới thiệu",
    "apply.submit": "Đăng ký tư vấn",
    "apply.success": "Đăng ký tư vấn đã được tiếp nhận. Chúng tôi sẽ sớm liên hệ.",


    "common.loading": "Đang tải...",
    "common.error": "Đã xảy ra lỗi.",
    "common.required": "Bắt buộc",
    "common.optional": "Tùy chọn",
};

const dict: Record<Locale, DictShape> = { ko: koDict, vi: viDict };

export type Dict = DictShape;
export type DictKey = keyof Dict;

export async function getLocale(): Promise<Locale> {
  // 동적 import — next/headers(서버 전용)를 정적 import 하면 이 모듈을 import 하는
  // 클라이언트 컴포넌트 빌드가 깨진다(tr/Locale 만 쓰는 client 도 같이 import 하므로).
  // getLocale 은 서버에서만 호출되므로 런타임 동적 import 로 격리한다.
  const { cookies } = await import("next/headers");
  const c = await cookies();
  const v = c.get("locale")?.value;
  if (v === "ko" || v === "vi") return v;
  return DEFAULT_LOCALE;
}

export async function getDict(): Promise<Dict> {
  const locale = await getLocale();
  return dict[locale];
}

export function getDictByLocale(locale: Locale): Dict {
  return dict[locale];
}

export function t(locale: Locale, key: DictKey): string {
  return dict[locale][key];
}

/**
 * 인라인 한/베 번역 — 사전 키를 만들 만큼 재사용되지 않는 일회성 UI 문구용.
 *   tr(locale, "학생 목록", "Danh sách sinh viên")
 * 외부 어드민(유학센터) 화면처럼 베트남어가 기본이고 한국어 토글만 필요한 곳에서 사용.
 */
export function tr(locale: Locale, ko: string, vi: string): string {
  return locale === "ko" ? ko : vi;
}

/**
 * 한국어 · 베트남어 이름을 나란히 보일 때의 순서.
 *   main = 화면 언어의 이름(굵게), sub = 다른 언어의 이름(흐리게).
 *   베트남어 이름이 없으면 한국어가 main 이고 sub 는 없다.
 */
export function namePair(
  locale: Locale,
  ko: string,
  vi: string | null | undefined
): { main: string; sub: string | null } {
  if (!vi) return { main: ko, sub: null };
  return locale === "vi" ? { main: vi, sub: ko } : { main: ko, sub: vi };
}

/**
 * 서버 액션의 오류 문구용 — 그 자리에서 화면 언어를 읽어 고른다.
 *
 * 액션은 요청마다 실행되므로 여기서 읽으면 된다. 함수 앞에 locale 을 따로
 * 받아 두지 않아도 되고, 호출부는 `await trAsync("한국어", "Tiếng Việt")` 한 줄이다.
 */
export async function trAsync(ko: string, vi: string): Promise<string> {
  return tr(await getLocale(), ko, vi);
}
