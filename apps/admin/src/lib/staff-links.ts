import { NAV_GROUPS } from "@/lib/nav";

// 직원 Claude(조회 연결 프로그램)가 읽는 어드민 링크 목록. /api/staff-links 가 그대로 내보낸다.
// Claude 는 DB 를 조회만 하고, 바꾸는 일이나 막힌 정보(연락처 · 여권 · 학생이 낸 서류)는 여기 있는 주소로 안내한다.
// 메뉴는 사이드바 정의(NAV_GROUPS)에서 바로 만들므로 메뉴를 바꾸면 목록도 같이 바뀐다.
// 상세 화면 주소는 DETAILS 에 적고, staff-links.test 가 그 주소의 page 가 실제로 있는지 검사한다.
// 주소 안의 {이름} 은 조회용 뷰(staff_read)의 같은 이름 칸 값으로 바꿔 쓴다.

type DetailLink = {
  key: string;
  label: string;
  /** {student_id} 같은 자리는 staff_read 뷰의 칸 이름 */
  path: string;
  /** 무엇을 보거나 할 때 주는 링크인가 */
  use: string;
};

export const DETAILS: readonly DetailLink[] = [
  {
    key: "student",
    label: "유학생 상세",
    path: "/managed-students/{student_id}",
    use: "한 유학생의 연락처 · 생년월일 · 여권 · 올린 서류를 보거나, 정보 · 지원 · 서류 · 정산(서비스 금액 · 입금 내역 · 대행비 · 매출 신고액)을 고칠 때",
  },
  {
    key: "university",
    label: "대학교 상세",
    path: "/universities/{university_id}",
    use: "한 대학의 소개 정보를 보거나 고칠 때",
  },
  {
    key: "department",
    label: "학과 상세",
    path: "/departments/{department_id}",
    use: "한 학과의 소개 정보를 보거나 고칠 때",
  },
  {
    key: "university_admissions",
    label: "대학 입학서류",
    path: "/admissions/{university_id}",
    use: "한 대학의 모집요강 · 양식 파일 · 제출 서류를 보거나 고칠 때. 공개 링크가 없는 모집요강 원본도 여기서 받는다",
  },
  {
    key: "admission_spec",
    label: "모집요강 상세",
    path: "/admissions/specs/{spec_id}",
    use: "한 모집요강의 학과 · 학기 일정 · 학비 · 서류를 보거나 고칠 때",
  },
  {
    key: "form_file",
    label: "양식 파일 상세",
    path: "/admissions/forms/{form_file_id}",
    use: "한 양식 파일의 칸 배치 · 문항을 보거나 고칠 때",
  },
];

export type StaffLinks = {
  admin: string;
  note: string;
  menus: { group: string; label: string; url: string }[];
  details: { key: string; label: string; url: string; use: string }[];
};

/** base = 어드민 주소(https://…). 끝에 / 없이 */
export function staffLinks(base: string): StaffLinks {
  return {
    admin: "유학 어드민",
    note: "여기 있는 주소만 쓴다. 목록에 없는 주소는 만들지 않는다. 링크를 열려면 어드민 로그인과 권한이 필요하다.",
    menus: NAV_GROUPS.flatMap((group) =>
      group.items
        .filter((item) => !item.disabled)
        .map((item) => ({
          group: group.label,
          label: item.label,
          url: /^https?:\/\//.test(item.href)
            ? item.href
            : `${base}${item.href === "/" ? "" : item.href}`,
        }))
    ),
    details: DETAILS.map(({ path, ...rest }) => ({ ...rest, url: `${base}${path}` })),
  };
}
