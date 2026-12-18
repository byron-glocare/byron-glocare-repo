import Link from "next/link";
import { Search } from "lucide-react";

import { createAdminClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StudentSettlementRow } from "@/components/student-settlement-editor";
import {
  SETTLEMENT_ITEMS,
  SETTLEMENT_SELECT,
  amountOf,
  dateOf,
  settlementFromRow,
  settlementSummary,
} from "@/lib/study/student-settlement";

export const dynamic = "force-dynamic";

const selectClass = "h-8 rounded-md border border-input bg-background px-2 text-sm";

const VIEW_LABEL: Record<string, string> = {
  "": "전체",
  pending: "날짜 빈 항목 있음",
  mismatch: "받은 돈 · 나눈 돈 합 다름",
};

function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v ?? "").trim();
}

/**
 * /student-settlements — 유학생 정산 목록 (KAN-137).
 *   학생마다 예약금 · 잔금 · 대행비 · 매출의 금액과 날짜를 한 표로 보고 같은 칸에서 바로 고친다.
 *   저장한 적 없는 학생은 기본 금액(각 15만원)으로 보인다. 날짜가 비어 있으면 아직.
 *   달(month)을 고르면 그 달에 날짜가 든 항목만 합계에 넣고, 그런 항목이 있는 학생만 보인다.
 *   유학센터 단위 인보이스(/study-invoices)와는 다른 화면이다.
 */
export default async function StudentSettlementsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = one(sp.q);
  const orgFilter = one(sp.org);
  const view = one(sp.view);
  const monthRaw = one(sp.month);
  const month = /^\d{4}-\d{2}$/.test(monthRaw) ? monthRaw : "";

  const admin = createAdminClient();
  const [{ data: students, error: studentsError }, { data: orgs }, { data: rows, error: rowsError }] =
    await Promise.all([
      admin
        .from("study_managed_students")
        .select("id, org_id, source, name, closed_at, created_at")
        .order("created_at", { ascending: false }),
      admin.from("study_center_orgs").select("id, name_ko, name_vi"),
      admin.from("study_student_settlements").select(SETTLEMENT_SELECT),
    ]);

  const orgName = new Map((orgs ?? []).map((o) => [o.id, o.name_ko || o.name_vi]));
  const rowByStudent = new Map((rows ?? []).map((r) => [r.student_id, r]));

  const all = (students ?? []).map((s) => {
    const settlement = settlementFromRow(rowByStudent.get(s.id));
    return {
      id: s.id,
      name: s.name,
      orgId: s.org_id,
      centerName: s.org_id ? orgName.get(s.org_id) ?? "—" : s.source === "self" ? "본사 직접 (B2C)" : "—",
      closed: !!s.closed_at,
      saved: rowByStudent.has(s.id),
      settlement,
      summary: settlementSummary(settlement),
    };
  });

  const qLower = q.toLowerCase();
  const inMonth = (d: string | null) => !!d && d.startsWith(month);
  const list = all.filter((r) => {
    if (qLower && !r.name.toLowerCase().includes(qLower)) return false;
    if (orgFilter === "self" ? r.orgId !== null : orgFilter && r.orgId !== orgFilter) return false;
    if (view === "pending" && r.summary.pending === 0) return false;
    if (view === "mismatch" && r.summary.diff === 0) return false;
    if (month && !SETTLEMENT_ITEMS.some((it) => inMonth(dateOf(r.settlement, it.key)))) return false;
    return true;
  });

  // 합계 — 항목마다 금액 합과, 그 가운데 날짜가 들어간(달을 고르면 그 달에 날짜가 든) 금액 합
  const totals = SETTLEMENT_ITEMS.map((it) => {
    let sum = 0;
    let done = 0;
    let doneCount = 0;
    for (const r of list) {
      const a = amountOf(r.settlement, it.key);
      const d = dateOf(r.settlement, it.key);
      if (month) {
        if (inMonth(d)) {
          done += a;
          doneCount += 1;
        }
      } else {
        sum += a;
        if (d) {
          done += a;
          doneCount += 1;
        }
      }
    }
    return { ...it, sum, done, doneCount };
  });

  const orgOptions = [...orgName.entries()].sort((a, b) => a[1].localeCompare(b[1], "ko"));
  const hasFilter = !!(q || orgFilter || view || month);
  const error = studentsError ?? rowsError;

  return (
    <>
      <PageHeader
        title="학생 정산"
        description="유학생마다 예약금 · 잔금 · 대행비 · 매출의 금액과 날짜. 표에서 바로 고치고 줄마다 저장합니다."
        breadcrumbs={[{ label: "학생 정산" }]}
      />
      <div className="p-6 space-y-4">
        <form method="get" className="flex flex-wrap items-end gap-2">
          <label className="space-y-1 text-xs text-muted-foreground">
            이름
            <div className="relative">
              <Search className="absolute left-2 top-2 size-4 text-muted-foreground" />
              <Input name="q" defaultValue={q} placeholder="학생 이름" className="w-48 pl-7" />
            </div>
          </label>
          <label className="space-y-1 text-xs text-muted-foreground">
            유학센터
            <select name="org" defaultValue={orgFilter} className={`block ${selectClass}`}>
              <option value="">전체</option>
              <option value="self">본사 직접 (B2C)</option>
              {orgOptions.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs text-muted-foreground">
            보기
            <select name="view" defaultValue={view} className={`block ${selectClass}`}>
              {Object.entries(VIEW_LABEL).map(([v, label]) => (
                <option key={v} value={v}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs text-muted-foreground">
            날짜 달
            <Input type="month" name="month" defaultValue={month} className="w-40" />
          </label>
          <button type="submit" className={buttonVariants({ size: "sm" })}>
            찾기
          </button>
          {hasFilter ? (
            <Link href="/student-settlements" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              조건 지우기
            </Link>
          ) : null}
        </form>

        {error ? (
          <Card className="p-6 text-sm text-destructive">데이터를 불러오지 못했습니다: {error.message}</Card>
        ) : (
          <>
            <Card className="p-4">
              <div className="mb-2 text-xs text-muted-foreground">
                {month
                  ? `${month} 에 날짜가 든 항목의 합계 (학생 ${list.length}명)`
                  : `아래 표 학생 ${list.length}명의 합계 — 괄호 안은 날짜가 들어간(끝난) 것`}
              </div>
              <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {totals.map((t) => (
                  <div key={t.key}>
                    <dt className="text-xs text-muted-foreground">
                      {t.label} · {t.dateLabel}
                    </dt>
                    <dd className="mt-0.5 text-sm">
                      {month ? (
                        <>
                          <b>{t.done.toLocaleString("ko-KR")}원</b>{" "}
                          <span className="text-xs text-muted-foreground">({t.doneCount}건)</span>
                        </>
                      ) : (
                        <>
                          <b>{t.sum.toLocaleString("ko-KR")}원</b>{" "}
                          <span className="text-xs text-muted-foreground">
                            ({t.done.toLocaleString("ko-KR")}원 · {t.doneCount}건)
                          </span>
                        </>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </Card>

            {list.length === 0 ? (
              <Card className="p-12 text-center text-sm text-muted-foreground">
                {hasFilter ? "조건에 맞는 학생이 없습니다." : "유학생이 없습니다."}
              </Card>
            ) : (
              <Card className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>학생</TableHead>
                      {SETTLEMENT_ITEMS.map((it) => (
                        <TableHead key={it.key}>
                          {it.label}
                          <div className="text-[11px] font-normal text-muted-foreground">금액 · {it.dateLabel}</div>
                        </TableHead>
                      ))}
                      <TableHead>확인</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {list.map((r) => (
                      <StudentSettlementRow
                        key={r.id}
                        studentId={r.id}
                        name={r.name}
                        centerName={r.centerName}
                        closed={r.closed}
                        initial={r.settlement}
                      />
                    ))}
                  </TableBody>
                </Table>
              </Card>
            )}
          </>
        )}
      </div>
    </>
  );
}
