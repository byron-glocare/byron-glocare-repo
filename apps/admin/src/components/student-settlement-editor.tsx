"use client";

/**
 * 유학생 정산 카드 (KAN-137 → KAN-140 다시 짬) — 학생 상세의 「정산」 카드.
 *   서비스 금액 · 입금 내역(여러 줄) · 대행비 · 매출 신고액(날짜 · 메모)을 고치고 한 번에 저장한다.
 *   머리에 입금 합계 / 서비스 금액 · 남은 금액.
 */

import { useMemo, useRef, useState, useTransition } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { saveStudentSettlementAction } from "@/app/(app)/student-settlements/actions";
import {
  MAX_PAYMENTS,
  parseAmount,
  remainLabel,
  type SettlementInput,
  type StudentSettlement,
} from "@/lib/study/student-settlement";

type PaymentDraft = { key: number; date: string; amount: string };
type Draft = Omit<SettlementInput, "payments"> & { payments: PaymentDraft[] };

const fmt = (n: number) => n.toLocaleString("ko-KR");

/** 처음 줄 key 는 1..n — 새 줄은 keyRef 로 n+1 부터 */
function toDraft(s: StudentSettlement): Draft {
  return {
    service_amount: fmt(s.service_amount),
    payments: s.payments.map((p, i) => ({ key: i + 1, date: p.date, amount: fmt(p.amount) })),
    agency_fee_amount: fmt(s.agency_fee_amount),
    revenue_amount: fmt(s.revenue_amount),
    revenue_date: s.revenue_date ?? "",
    revenue_memo: s.revenue_memo ?? "",
  };
}

/** 저장된 값과 비교할 때 줄 key 는 빼고 본다 */
function signature(d: Draft): string {
  return JSON.stringify({ ...d, payments: d.payments.map(({ date, amount }) => ({ date, amount })) });
}

function todayLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** 금액 칸을 떠날 때 쉼표 붙여 보기 좋게 — 숫자가 아니면 그대로 */
function tidy(v: string): string {
  const n = parseAmount(v);
  return n == null ? v : fmt(n);
}

const labelClass = "text-sm leading-8 text-muted-foreground";
const amountClass = "w-40 text-right tabular-nums";
const dateClass = "w-40";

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
  const keyRef = useRef(initial.payments.length);
  const nextKey = () => ++keyRef.current;
  const [savedDraft, setSavedDraft] = useState<Draft>(() => toDraft(initial));
  const [draft, setDraft] = useState<Draft>(savedDraft);
  const [everSaved, setEverSaved] = useState(saved);
  const [pending, start] = useTransition();

  const dirty = useMemo(() => signature(draft) !== signature(savedDraft), [draft, savedDraft]);
  const service = parseAmount(draft.service_amount);
  const paid = draft.payments.reduce((a, p) => a + (parseAmount(p.amount) ?? 0), 0);
  const remain = (service ?? 0) - paid;

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const setPayment = (key: number, patch: Partial<PaymentDraft>) =>
    setDraft((d) => ({ ...d, payments: d.payments.map((p) => (p.key === key ? { ...p, ...patch } : p)) }));
  const addPayment = () =>
    setDraft((d) => ({ ...d, payments: [...d.payments, { key: nextKey(), date: todayLocal(), amount: "" }] }));
  const removePayment = (key: number) =>
    setDraft((d) => ({ ...d, payments: d.payments.filter((p) => p.key !== key) }));

  const save = () =>
    start(async () => {
      const res = await saveStudentSettlementAction(studentId, {
        ...draft,
        payments: draft.payments.map(({ date, amount }) => ({ date, amount })),
      });
      if (!res.ok) {
        toast.error("저장하지 못했습니다", { description: res.error });
        return;
      }
      // 서버가 저장한 모양(다 빈 줄 버림 · 날짜 순 · 쉼표)으로 맞춘다
      const next: Draft = {
        service_amount: tidy(draft.service_amount),
        payments: draft.payments
          .filter((p) => p.date.trim() || p.amount.trim())
          .map((p) => ({ ...p, amount: tidy(p.amount) }))
          .sort((a, b) => a.date.localeCompare(b.date)),
        agency_fee_amount: tidy(draft.agency_fee_amount),
        revenue_amount: tidy(draft.revenue_amount),
        revenue_date: draft.revenue_date,
        revenue_memo: draft.revenue_memo.trim(),
      };
      setDraft(next);
      setSavedDraft(next);
      setEverSaved(true);
      toast.success("정산을 저장했습니다.");
    });

  const remainClass =
    remain > 0 ? "text-muted-foreground" : remain < 0 ? "text-amber-600 dark:text-amber-400" : "text-success";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">정산</CardTitle>
        <CardAction className="text-sm tabular-nums text-muted-foreground">
          입금 {fmt(paid)} / {service == null ? "—" : fmt(service)}원 ·{" "}
          <span className={remainClass}>{remainLabel(remain)}</span>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-4">
        {!everSaved ? (
          <p className="text-xs text-muted-foreground">아직 저장한 적 없음 — 기본 금액을 보여 줍니다.</p>
        ) : null}

        <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-[7rem_minmax(0,1fr)] sm:items-start">
          <label htmlFor={`settle-service-${studentId}`} className={labelClass}>
            서비스 금액
          </label>
          <div className="flex items-center gap-1.5">
            <Input
              id={`settle-service-${studentId}`}
              inputMode="numeric"
              value={draft.service_amount}
              aria-invalid={service == null || undefined}
              onChange={(ev) => set("service_amount", ev.target.value)}
              onBlur={() => set("service_amount", tidy(draft.service_amount))}
              className={amountClass}
            />
            <span className="text-sm text-muted-foreground">원</span>
          </div>

          <span className={labelClass}>입금 내역</span>
          <div className="space-y-2">
            {draft.payments.length === 0 ? (
              <p className={labelClass}>아직 입금이 없습니다.</p>
            ) : (
              draft.payments.map((p, i) => {
                const bad = p.amount.trim() !== "" && !parseAmount(p.amount);
                return (
                  <div key={p.key} className="flex flex-wrap items-center gap-1.5">
                    <Input
                      type="date"
                      aria-label={`입금 ${i + 1} 날짜`}
                      value={p.date}
                      onChange={(ev) => setPayment(p.key, { date: ev.target.value })}
                      className={dateClass}
                    />
                    <Input
                      inputMode="numeric"
                      aria-label={`입금 ${i + 1} 금액`}
                      placeholder="금액"
                      value={p.amount}
                      aria-invalid={bad || undefined}
                      onChange={(ev) => setPayment(p.key, { amount: ev.target.value })}
                      onBlur={() => setPayment(p.key, { amount: tidy(p.amount) })}
                      className={amountClass}
                    />
                    <span className="text-sm text-muted-foreground">원</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`입금 ${i + 1} 지우기`}
                      onClick={() => removePayment(p.key)}
                    >
                      <X className="text-muted-foreground" />
                    </Button>
                  </div>
                );
              })
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addPayment}
              disabled={draft.payments.length >= MAX_PAYMENTS}
            >
              <Plus />
              입금 추가
            </Button>
          </div>

          <div className="border-t sm:col-span-2" />

          <label htmlFor={`settle-agency-${studentId}`} className={labelClass}>
            대행비
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            <Input
              id={`settle-agency-${studentId}`}
              inputMode="numeric"
              value={draft.agency_fee_amount}
              aria-invalid={parseAmount(draft.agency_fee_amount) == null || undefined}
              onChange={(ev) => set("agency_fee_amount", ev.target.value)}
              onBlur={() => set("agency_fee_amount", tidy(draft.agency_fee_amount))}
              className={amountClass}
            />
            <span className="text-sm text-muted-foreground">원</span>
            <span className="ml-2 text-xs text-muted-foreground">유학센터 서류 발급 대행비</span>
          </div>

          <label htmlFor={`settle-revenue-${studentId}`} className={labelClass}>
            매출 신고액
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            <Input
              id={`settle-revenue-${studentId}`}
              inputMode="numeric"
              value={draft.revenue_amount}
              aria-invalid={parseAmount(draft.revenue_amount) == null || undefined}
              onChange={(ev) => set("revenue_amount", ev.target.value)}
              onBlur={() => set("revenue_amount", tidy(draft.revenue_amount))}
              className={amountClass}
            />
            <span className="text-sm text-muted-foreground">원</span>
            <Input
              type="date"
              aria-label="매출 신고 날짜"
              value={draft.revenue_date}
              onChange={(ev) => set("revenue_date", ev.target.value)}
              className={`${dateClass} sm:ml-2`}
            />
            <Input
              aria-label="매출 신고 메모"
              placeholder="메모"
              maxLength={1000}
              value={draft.revenue_memo}
              onChange={(ev) => set("revenue_memo", ev.target.value)}
              className="min-w-40 flex-1"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!dirty || pending}
            onClick={() => setDraft(savedDraft)}
          >
            되돌리기
          </Button>
          <Button type="button" size="sm" disabled={!dirty || pending} onClick={save}>
            {pending ? "저장 중…" : "저장"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
