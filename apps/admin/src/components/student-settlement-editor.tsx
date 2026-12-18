"use client";

/**
 * 유학생 정산 편집 (KAN-137) — 예약금 · 잔금 · 대행비 · 매출의 금액 · 날짜.
 *   StudentSettlementCard : 학생 상세의 「정산」 카드 (메모 포함)
 *   StudentSettlementRow  : /student-settlements 목록의 한 줄 (같은 칸에서 바로 고침, 메모는 그대로 둔다)
 * 저장은 saveStudentSettlementAction 하나를 같이 쓴다.
 */

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { TableCell, TableRow } from "@/components/ui/table";
import { saveStudentSettlementAction } from "@/app/(app)/student-settlements/actions";
import {
  SETTLEMENT_ITEMS,
  parseAmount,
  settlementSummary,
  type SettlementItemKey,
  type StudentSettlement,
} from "@/lib/study/student-settlement";

type Draft = Record<`${SettlementItemKey}_amount` | `${SettlementItemKey}_date` | "memo", string>;

function toDraft(s: StudentSettlement): Draft {
  return {
    deposit_amount: s.deposit_amount.toLocaleString("ko-KR"),
    deposit_date: s.deposit_date ?? "",
    balance_amount: s.balance_amount.toLocaleString("ko-KR"),
    balance_date: s.balance_date ?? "",
    agency_fee_amount: s.agency_fee_amount.toLocaleString("ko-KR"),
    agency_fee_date: s.agency_fee_date ?? "",
    revenue_amount: s.revenue_amount.toLocaleString("ko-KR"),
    revenue_date: s.revenue_date ?? "",
    memo: s.memo ?? "",
  };
}

/** 입력 중인 값으로 합계 계산 — 금액이 잘못 들어간 칸은 0 으로 보고 invalid 표시 */
function draftNumbers(d: Draft): { settlement: StudentSettlement; invalid: Set<SettlementItemKey> } {
  const invalid = new Set<SettlementItemKey>();
  const amt = (k: SettlementItemKey) => {
    const n = parseAmount(d[`${k}_amount` as const]);
    if (n == null) invalid.add(k);
    return n ?? 0;
  };
  return {
    settlement: {
      deposit_amount: amt("deposit"),
      deposit_date: d.deposit_date || null,
      balance_amount: amt("balance"),
      balance_date: d.balance_date || null,
      agency_fee_amount: amt("agency_fee"),
      agency_fee_date: d.agency_fee_date || null,
      revenue_amount: amt("revenue"),
      revenue_date: d.revenue_date || null,
      memo: d.memo || null,
    },
    invalid,
  };
}

function useSettlementDraft(studentId: string, initial: StudentSettlement) {
  const [saved, setSaved] = useState<Draft>(() => toDraft(initial));
  const [draft, setDraft] = useState<Draft>(saved);
  const [pending, start] = useTransition();
  const dirty = useMemo(() => (Object.keys(draft) as (keyof Draft)[]).some((k) => draft[k] !== saved[k]), [draft, saved]);
  const { settlement, invalid } = useMemo(() => draftNumbers(draft), [draft]);
  const summary = settlementSummary(settlement);

  const set = (k: keyof Draft, v: string) => setDraft((d) => ({ ...d, [k]: v }));
  /** 금액 칸을 떠날 때 쉼표 붙여 보기 좋게 */
  const tidyAmount = (k: SettlementItemKey) => {
    const n = parseAmount(draft[`${k}_amount` as const]);
    if (n != null) set(`${k}_amount` as const, n.toLocaleString("ko-KR"));
  };
  const save = () =>
    start(async () => {
      const res = await saveStudentSettlementAction(studentId, draft);
      if (res.ok) {
        const next = { ...draft };
        for (const it of SETTLEMENT_ITEMS) {
          const n = parseAmount(next[`${it.key}_amount` as const]);
          if (n != null) next[`${it.key}_amount` as const] = n.toLocaleString("ko-KR");
        }
        next.memo = next.memo.trim();
        setDraft(next);
        setSaved(next);
        toast.success("정산을 저장했습니다.");
      } else {
        toast.error("저장하지 못했습니다", { description: res.error });
      }
    });
  const reset = () => setDraft(saved);

  return { draft, set, tidyAmount, dirty, pending, save, reset, summary, invalid };
}

function won(n: number): string {
  return `${n.toLocaleString("ko-KR")}원`;
}

function SummaryLine({ summary }: { summary: ReturnType<typeof settlementSummary> }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
      <span>
        받은 돈(예약금+잔금) <b>{won(summary.received)}</b>
      </span>
      <span>
        나눈 돈(대행비+매출) <b>{won(summary.split)}</b>
      </span>
      {summary.diff !== 0 ? (
        <span className="text-amber-600 dark:text-amber-400">
          두 합이 {won(Math.abs(summary.diff))} 다릅니다 ({summary.diff > 0 ? "받은 돈이 많음" : "나눈 돈이 많음"})
        </span>
      ) : null}
    </div>
  );
}

/** 학생 상세의 「정산」 카드 본문 */
export function StudentSettlementCard({
  studentId,
  initial,
  saved,
}: {
  studentId: string;
  initial: StudentSettlement;
  /** DB 에 줄이 있는가 — 없으면 기본 금액을 보여 주는 중 */
  saved: boolean;
}) {
  const e = useSettlementDraft(studentId, initial);
  return (
    <div className="space-y-4">
      {!saved ? (
        <p className="text-xs text-muted-foreground">
          아직 저장한 적 없음 — 기본 금액(각 15만원)을 보여 줍니다. 날짜가 비어 있으면 아직입니다.
        </p>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        {SETTLEMENT_ITEMS.map((it) => (
          <div key={it.key} className="rounded-lg border p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">{it.label}</span>
              <span className="text-xs text-muted-foreground">
                {e.draft[`${it.key}_date` as const] ? "완료" : "아직"}
              </span>
            </div>
            <label className="grid grid-cols-[5.5rem_1fr] items-center gap-2 text-xs text-muted-foreground">
              금액(원)
              <Input
                inputMode="numeric"
                value={e.draft[`${it.key}_amount` as const]}
                aria-invalid={e.invalid.has(it.key) || undefined}
                onChange={(ev) => e.set(`${it.key}_amount` as const, ev.target.value)}
                onBlur={() => e.tidyAmount(it.key)}
                className="text-right"
              />
            </label>
            <label className="grid grid-cols-[5.5rem_1fr] items-center gap-2 text-xs text-muted-foreground">
              {it.dateLabel}
              <Input
                type="date"
                value={e.draft[`${it.key}_date` as const]}
                onChange={(ev) => e.set(`${it.key}_date` as const, ev.target.value)}
              />
            </label>
          </div>
        ))}
      </div>
      <label className="block space-y-1 text-xs text-muted-foreground">
        메모
        <Textarea
          value={e.draft.memo}
          onChange={(ev) => e.set("memo", ev.target.value)}
          rows={2}
          maxLength={1000}
          placeholder="예: 잔금 두 번에 나눠 받음"
        />
      </label>
      <SummaryLine summary={e.summary} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" disabled={!e.dirty || e.pending} onClick={e.reset}>
          되돌리기
        </Button>
        <Button type="button" size="sm" disabled={!e.dirty || e.pending || e.invalid.size > 0} onClick={e.save}>
          {e.pending ? "저장 중…" : "저장"}
        </Button>
      </div>
    </div>
  );
}

/** /student-settlements 목록의 한 줄 */
export function StudentSettlementRow({
  studentId,
  name,
  centerName,
  closed,
  initial,
}: {
  studentId: string;
  name: string;
  centerName: string;
  closed: boolean;
  initial: StudentSettlement;
}) {
  const e = useSettlementDraft(studentId, initial);
  return (
    <TableRow className={e.dirty ? "bg-amber-50/60 dark:bg-amber-950/20" : undefined}>
      <TableCell className="align-top">
        <Link href={`/managed-students/${studentId}`} className="font-medium hover:underline">
          {name}
        </Link>
        {closed ? <span className="ml-1 text-xs text-muted-foreground">(종료)</span> : null}
        <div className="mt-0.5 text-xs text-muted-foreground">{centerName}</div>
      </TableCell>
      {SETTLEMENT_ITEMS.map((it) => (
        <TableCell key={it.key} className="align-top">
          <div className="w-32 space-y-1">
            <Input
              inputMode="numeric"
              aria-label={`${it.label} 금액`}
              value={e.draft[`${it.key}_amount` as const]}
              aria-invalid={e.invalid.has(it.key) || undefined}
              onChange={(ev) => e.set(`${it.key}_amount` as const, ev.target.value)}
              onBlur={() => e.tidyAmount(it.key)}
              className="h-7 text-right"
            />
            <Input
              type="date"
              aria-label={`${it.label} ${it.dateLabel}`}
              title={it.dateLabel}
              value={e.draft[`${it.key}_date` as const]}
              onChange={(ev) => e.set(`${it.key}_date` as const, ev.target.value)}
              className="h-7 text-xs"
            />
          </div>
        </TableCell>
      ))}
      <TableCell className="align-top text-xs">
        {e.summary.diff !== 0 ? (
          <span className="text-amber-600 dark:text-amber-400">합 {won(Math.abs(e.summary.diff))} 차이</span>
        ) : e.summary.pending > 0 ? (
          <span className="text-muted-foreground">날짜 빔 {e.summary.pending}</span>
        ) : (
          <span className="text-success">완료</span>
        )}
      </TableCell>
      <TableCell className="align-top text-right">
        <Button
          type="button"
          size="sm"
          variant={e.dirty ? "default" : "outline"}
          disabled={!e.dirty || e.pending || e.invalid.size > 0}
          onClick={e.save}
        >
          {e.pending ? "저장 중…" : "저장"}
        </Button>
      </TableCell>
    </TableRow>
  );
}
