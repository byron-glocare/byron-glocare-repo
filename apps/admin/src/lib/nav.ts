import {
  BookOpen,
  Building2,
  CalendarDays,
  ClipboardList,
  Database,
  DollarSign,
  FileText,
  Film,
  FlaskConical,
  Inbox,
  LayoutDashboard,
  Megaphone,
  MessageSquare,
  Plane,
  Radio,
  Receipt,
  School,
  Settings,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** 준비 중 — 메뉴는 보이지만 클릭/이동 비활성 */
  disabled?: boolean;
};

export type NavGroup = {
  /** 빈 문자열이면 그룹 헤더 없음 (최상위 항목) */
  label: string;
  items: NavItem[];
};

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "",
    items: [{ href: "/", label: "대시보드", icon: LayoutDashboard }],
  },
  {
    label: "요양보호",
    // 요양 업무는 새 요양 어드민(admin.glocare.co.kr)으로 옮겼다(2026-12-01 전환).
    // 여기서는 교육생 · 요양보호사 · 교육원 · 요양원 · 정산 메뉴를 가리고, 지난 문자 기록을 볼 수 있게 알림 발송만 남긴다.
    // 가린 화면의 주소(/customers 등)는 그대로 열린다 — 옛 기록을 확인할 때만 쓴다.
    items: [
      { href: "https://admin.glocare.co.kr", label: "새 요양 어드민으로", icon: Users },
      { href: "/sms", label: "알림 발송(지난 기록)", icon: MessageSquare },
    ],
  },
  {
    label: "대학",
    items: [
      { href: "/universities", label: "대학교", icon: School },
      { href: "/departments", label: "학과", icon: BookOpen },
      { href: "/offerings", label: "모집", icon: Megaphone },
      { href: "/calendar", label: "모집 일정", icon: CalendarDays },
      { href: "/university-requests", label: "대학 요청 (개발중)", icon: Inbox },
      { href: "/admissions", label: "입학서류", icon: ClipboardList },
      { href: "/student-data-types", label: "데이터", icon: Database },
    ],
  },
  {
    label: "유학",
    items: [
      { href: "/managed-students", label: "유학생", icon: Plane },
      { href: "/students", label: "상담", icon: Inbox },
      { href: "/study-centers", label: "유학센터", icon: Building2 },
      { href: "/study-cases", label: "사례", icon: Film },
      { href: "/study-channels", label: "SNS", icon: Radio },
      { href: "/student-settlements", label: "학생 정산", icon: Receipt },
      { href: "/study-invoices", label: "정산", icon: FileText },
      { href: "/pricing-plans", label: "유학센터 상품", icon: DollarSign },
      { href: "/issuance-orders", label: "발급 대행 (개발중)", icon: Receipt },
      { href: "/issuance-pricing", label: "발급 단가표 (개발중)", icon: DollarSign },
      // "유학센터 회사"(center-orgs) 메뉴는 유학센터(study_centers)로 통합되어 제거됨.
    ],
  },
  {
    label: "시스템",
    items: [
      { href: "/accounts", label: "계정 관리", icon: ShieldCheck },
      { href: "/test/form-fill", label: "양식 채움 테스트", icon: FlaskConical },
      { href: "/settings", label: "설정", icon: Settings },
    ],
  },
];
