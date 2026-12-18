import Link from "next/link";
import { Search } from "lucide-react";

import { createAdminClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  SETTLEMENT_SELECT,
  remainLabel,
  settlementFromRow,
  settlementSummary,
} from "@/lib/study/student-settlement";

export const dynamic = "force-dynamic";

const selectClass = "h-8 rounded-md border border-input bg-background px-2 text-sm";

const VIEW_LABEL: Record<string, string> = {
  "": "전체",
  unpaid: "남은 금액 있음",
  unreported: "매출 신고 안 함",
};

function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v ?? "").trim();
}

const fmt = (n: number) => n.toLocaleString("ko-KR");

/**
 * /student-settlements — 유학생 정산 목록 (KAN-137 · KAN-140).
 *   학생마다 서비스 금액 · 입금 합계 · 남은 금액 · 대행비 · 매출 신고액을 한 표로 본다.
 *   고치는 곳은 학생 상세의 「정산」 카드 — 이름을 누르면 간다.
 *   저장한 적 없는 학생은 기본 금액(서비스 30만 · 대행비 15만 · 매출 15만)으로 보인다.
 *   달(month)을 고르면 그 달 입금 · 그 달 매출 신고만 합계에 넣고, 그런 학생만 보인다.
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
  const inMonth = (d: string | null) => !!month && !!d && d.startsWith(month);

  const all = (students ?? []).map((s) => {
    const settlement = settlementFromRow(rowByStudent.get(s.id));
    const monthPaid = settlement.payments.filter((p) => inMonth(p.date)).reduce((a, p) => a + p.amount, 0);
    return {
      id: s.id,
      name: s.name,
      orgId: s.org_id,
      centerName: s.org_id ? orgName.get(s.org_id) ?? "—" : s.source === "self" ? "본사 직접 (B2C)" : "—",
      closed: !!s.closed_at,
      settlement,
      summary: settlementSummary(settlement),
      monthPaid,
      monthReported: inMonth(settlement.revenue_date),
    };
  });

  const qLower = q.toLowerCase();
  const list = all.filter((r) => {
    if (qLower && !r.name.toLowerCase().includes(qLower)) return false;
    if (orgFilter === "self" ? r.orgId !== null : orgFilter && r.orgId !== orgFilter) return false;
    if (view === "unpaid" && r.summary.remain <= 0) return false;
    if (view === "unreported" && r.settlement.revenue_date) return false;
    if (month && r.monthPaid === 0 && !r.monthReported) return false;
    return true;
  });

  // 합계 — 달을 고르면 그 달 입금 · 그 달 신고한 매출만
  const sum = (f: (r: (typeof list)[number]) => number) => list.reduce((a, r) => a + f(r), 0);
  const totals = month
    ? [
        { label: `${month} 입금`, value: sum((r) => r.monthPaid) },
        { label: `${month} 신고한 매출`, value: sum((r) => (r.monthReported ? r.settlement.revenue_amount : 0)) },
      ]
    : [
        { label: "서비스 금액", value: sum((r) => r.settlement.service_amount) },
        { label: "입금 합계", value: sum((r) => r.summary.paid) },
        { label: "남은 금액", value: sum((r) => Math.max(r.summary.remain, 0)) },
        { label: "대행비", value: sum((r) => r.settlement.agency_fee_amount) },
        {
          label: "매출 신고액 (신고함)",
          value: sum((r) => (r.settlement.revenue_date ? r.settlement.revenue_amount : 0)),
        },
      ];

  const orgOptions = [...orgName.entries()].sort((a, b) => a[1].localeCompare(b[1], "ko"));
  const hasFilter = !!(q || orgFilter || view || month);
  const error = studentsError ?? rowsError;

  return (
    <>
      <PageHeader
        title="학생 정산"
        description="유학생마다 서비스 금액 · 입금 · 대행비 · 매출 신고액. 고치려면 학생 이름을 눌러 상세의 정산 카드에서 고칩니다."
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
            달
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
              <div className="mb-2 text-xs text-muted-foreground">아래 표 학생 {list.length}명의 합계</div>
              <dl className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                {totals.map((t) => (
                  <div key={t.label}>
                    <dt className="text-xs text-muted-foreground">{t.label}</dt>
                    <dd className="mt-0.5 text-sm font-semibold tabular-nums">{fmt(t.value)}원</dd>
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
                      <TableHead className="text-right">서비스 금액</TableHead>
                      <TableHead className="text-right">입금</TableHead>
                      <TableHead>남은 금액</TableHead>
                      <TableHead className="text-right">대행비</TableHead>
                      <TableHead className="text-right">매출 신고액</TableHead>
                      <TableHead>신고일</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {list.map((r) => {
                      const remain = r.summary.remain;
                      return (
                        <TableRow key={r.id}>
                          <TableCell>
                            <Link href={`/managed-students/${r.id}`} className="font-medium hover:underline">
                              {r.name}
                            </Link>
                            {r.closed ? <span className="ml-1 text-xs text-muted-foreground">(종료)</span> : null}
                            <div className="mt-0.5 text-xs text-muted-foreground">{r.centerName}</div>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{fmt(r.settlement.service_amount)}</TableCell>
                          <TableCell className="text-right tabular-nums">
                            {fmt(r.summary.paid)}
                            {r.summary.count > 0 ? (
                              <div className="text-xs text-muted-foreground">
                                {r.summary.count}회 · 마지막 {r.summary.lastPaidOn}
                              </div>
                            ) : null}
                          </TableCell>
                          <TableCell
                            className={
                              remain > 0
                                ? "text-muted-foreground"
                                : remain < 0
                                  ? "text-amber-600 dark:text-amber-400"
                                  : "text-success"
                            }
                          >
                            {remainLabel(remain)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{fmt(r.settlement.agency_fee_amount)}</TableCell>
                          <TableCell className="text-right tabular-nums">{fmt(r.settlement.revenue_amount)}</TableCell>
                          <TableCell className="text-sm">
                            {r.settlement.revenue_date ?? <span className="text-muted-foreground">안 함</span>}
                            {r.settlement.revenue_memo ? (
                              <div className="max-w-48 truncate text-xs text-muted-foreground" title={r.settlement.revenue_memo}>
                                {r.settlement.revenue_memo}
                              </div>
                            ) : null}
                          </TableCell>
                        </TableRow>
                      );
                    })}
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
