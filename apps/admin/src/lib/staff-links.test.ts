import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { NAV_GROUPS } from "@/lib/nav";
import { DETAILS, staffLinks } from "@/lib/staff-links";

const appDir = join(__dirname, "..", "app", "(app)");

/** 경로(/managed-students/{student_id})에 맞는 page.tsx 가 (app) 아래에 있는가. {이름} 자리는 [이름] 폴더 */
function hasPage(path: string): boolean {
  const segments = path.split("?")[0].split("/").filter(Boolean);
  let dirs = [appDir];
  for (const segment of segments) {
    dirs = dirs.flatMap((dir) =>
      readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .filter((entry) =>
          segment.startsWith("{") ? /^\[[^.\]]+\]$/.test(entry.name) : entry.name === segment
        )
        .map((entry) => join(dir, entry.name))
    );
  }
  return dirs.some((dir) => existsSync(join(dir, "page.tsx")));
}

describe("직원용 링크 목록", () => {
  const links = staffLinks("https://admin.example");

  it("메뉴는 사이드바와 같고(준비 중 제외) 안쪽 주소마다 화면이 있다", () => {
    const sidebar = NAV_GROUPS.flatMap((group) =>
      group.items.filter((item) => !item.disabled).map((item) => item.label)
    );
    expect(links.menus.map((menu) => menu.label)).toEqual(sidebar);
    for (const group of NAV_GROUPS)
      for (const item of group.items)
        if (!item.disabled && item.href.startsWith("/"))
          expect(hasPage(item.href), item.href).toBe(true);
  });

  it("상세 화면 주소마다 화면이 있다", () => {
    for (const detail of DETAILS) expect(hasPage(detail.path), detail.path).toBe(true);
  });

  it("상세 주소의 자리 이름은 조회용 뷰의 칸 이름이다", () => {
    const columns = ["student_id", "university_id", "department_id", "spec_id", "form_file_id"];
    for (const detail of DETAILS)
      for (const [, name] of detail.path.matchAll(/\{([^}]+)\}/g)) expect(columns).toContain(name);
  });
});
