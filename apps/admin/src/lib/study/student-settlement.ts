/**
 * 유학생 정산 (KAN-137 → KAN-140 다시 짬) — 학생마다:
 *   서비스 금액  학생이 내야 할 총액 (기본 30만원, 고칠 수 있음)
 *   입금 내역    날짜 · 금액, 몇 번이든 나눠 낸 그대로 (실제 입금 한 건 = 한 줄)
 *   대행비       베트남 유학센터 서류 발급 대행비 (금액만, 기본 15만원)
 *   매출 신고액  금액(기본 15만원) · 신고한 날 · 메모
 * 예약금 · 잔금 구분은 없다(2026-12-18 김병준 결정). 자동 연동 · 세금계산서도 없다.
 * DB: public.study_student_settlements (0087 · 0088). 줄이 없으면 기본값으로 보여 주고 처음 저장할 때 만든다.
 */

export const SERVICE_DEFAULT_AMOUNT = 300_000;
export const SPLIT_DEFAULT_AMOUNT = 150_000;
export const MAX_PAYMENTS = 50;

export type SettlementPayment = { date: string; amount: number };

export type StudentSettlement = {
  service_amount: number;
  payments: SettlementPayment[];
  agency_fee_amount: number;
  revenue_amount: number;
  revenue_date: string | null;
  revenue_memo: string | null;
};

/** 화면에서 넘어오는 값 — 입력칸 글자 그대로 */
export type SettlementInput = {
  service_amount: string;
  payments: { date: string; amount: string }[];
  agency_fee_amount: string;
  revenue_amount: string;
  revenue_date: string;
  revenue_memo: string;
};

/** DB 에서 고르는 칸 — select 문자열 */
export const SETTLEMENT_SELECT =
  "student_id, service_amount, payments, agency_fee_amount, revenue_amount, revenue_date, revenue_memo, updated_at";

export function defaultSettlement(): StudentSettlement {
  return {
    service_amount: SERVICE_DEFAULT_AMOUNT,
    payments: [],
    agency_fee_amount: SPLIT_DEFAULT_AMOUNT,
    revenue_amount: SPLIT_DEFAULT_AMOUNT,
    revenue_date: null,
    revenue_memo: null,
  };
}

type SettlementRowLike = {
  service_amount?: unknown;
  payments?: unknown;
  agency_fee_amount?: unknown;
  revenue_amount?: unknown;
  revenue_date?: string | null;
  revenue_memo?: string | null;
};

/** DB 줄(없으면 null) → 화면 값. 없으면 기본값. 입금 내역은 날짜 순. */
export function settlementFromRow(row: SettlementRowLike | null | undefined): StudentSettlement {
  const d = defaultSettlement();
  if (!row) return d;
  return {
    service_amount: numOr(row.service_amount, d.service_amount),
    payments: paymentsFromJson(row.payments),
    agency_fee_amount: numOr(row.agency_fee_amount, d.agency_fee_amount),
    revenue_amount: numOr(row.revenue_amount, d.revenue_amount),
    revenue_date: row.revenue_date ?? null,
    revenue_memo: row.revenue_memo ?? null,
  };
}

function numOr(v: unknown, fallback: number): number {
  const n = Number(v);
  return v == null || !Number.isFinite(n) ? fallback : n;
}

/** jsonb payments → 올바른 줄만, 날짜 순 */
export function paymentsFromJson(v: unknown): SettlementPayment[] {
  if (!Array.isArray(v)) return [];
  const out: SettlementPayment[] = [];
  for (const p of v) {
    if (!p || typeof p !== "object") continue;
    const date = parseDate(String((p as { date?: unknown }).date ?? ""));
    const amount = Number((p as { amount?: unknown }).amount);
    if (!date || !Number.isSafeInteger(amount) || amount < 0) continue;
    out.push({ date, amount });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** 입금 합계 · 남은 금액(서비스 금액 − 입금 합계, 음수면 더 받음) · 마지막 입금일 */
export function settlementSummary(s: StudentSettlement) {
  const paid = s.payments.reduce((a, p) => a + p.amount, 0);
  const remain = s.service_amount - paid;
  const lastPaidOn = s.payments.length ? s.payments[s.payments.length - 1].date : null;
  return { paid, remain, lastPaidOn, count: s.payments.length };
}

/** 남은 금액 한 줄 글 */
export function remainLabel(remain: number): string {
  if (remain > 0) return `남은 금액 ${remain.toLocaleString("ko-KR")}원`;
  if (remain < 0) return `더 받음 ${(-remain).toLocaleString("ko-KR")}원`;
  return "완납";
}

/** 금액 입력 → 원 단위 정수. 쉼표 · 공백 · '원' 허용. 빈칸 · 음수 · 소수 · 너무 큰 값은 null */
export function parseAmount(raw: string): number | null {
  const t = raw.replace(/[,\s원]/g, "");
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  if (!Number.isSafeInteger(n) || n > 2_000_000_000) return null;
  return n;
}

/** 날짜 입력 → 'YYYY-MM-DD' 또는 null(빈칸). 형식이 틀리면 undefined */
export function parseDate(raw: string): string | null | undefined {
  const t = raw.trim();
  if (!t) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return undefined;
  const d = new Date(`${t}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== t) return undefined;
  return t;
}

/** 화면에서 넘어온 값 검사 → DB 에 쓸 값 또는 오류 문구. 날짜 · 금액이 다 빈 입금 줄은 버린다. */
export function validateSettlementInput(
  input: Partial<SettlementInput> | null | undefined
): { ok: true; value: StudentSettlement } | { ok: false; error: string } {
  const src = input ?? {};
  const amountField = (raw: unknown, label: string) => {
    const n = parseAmount(String(raw ?? ""));
    return n == null ? `${label}을 0 이상의 원 단위 숫자로 넣어 주세요.` : n;
  };

  const service = amountField(src.service_amount, "서비스 금액");
  if (typeof service === "string") return { ok: false, error: service };
  const agency = amountField(src.agency_fee_amount, "대행비");
  if (typeof agency === "string") return { ok: false, error: agency };
  const revenue = amountField(src.revenue_amount, "매출 신고액");
  if (typeof revenue === "string") return { ok: false, error: revenue };

  const revenueDate = parseDate(String(src.revenue_date ?? ""));
  if (revenueDate === undefined) return { ok: false, error: "매출 신고 날짜가 올바른 날짜가 아닙니다." };
  const revenueMemo = String(src.revenue_memo ?? "").trim();
  if (revenueMemo.length > 1000) return { ok: false, error: "메모는 1000자까지 쓸 수 있습니다." };

  const rawPayments = Array.isArray(src.payments) ? src.payments : [];
  const payments: SettlementPayment[] = [];
  for (const [i, p] of rawPayments.entries()) {
    const dateRaw = String(p?.date ?? "").trim();
    const amountRaw = String(p?.amount ?? "").trim();
    if (!dateRaw && !amountRaw) continue;
    const date = parseDate(dateRaw);
    if (!date) return { ok: false, error: `입금 ${i + 1}번째 줄의 날짜를 넣어 주세요.` };
    const amount = parseAmount(amountRaw);
    if (amount == null || amount === 0) return { ok: false, error: `입금 ${i + 1}번째 줄의 금액을 넣어 주세요.` };
    payments.push({ date, amount });
  }
  if (payments.length > MAX_PAYMENTS) return { ok: false, error: `입금은 ${MAX_PAYMENTS}건까지 넣을 수 있습니다.` };
  payments.sort((a, b) => a.date.localeCompare(b.date));

  return {
    ok: true,
    value: {
      service_amount: service,
      payments,
      agency_fee_amount: agency,
      revenue_amount: revenue,
      revenue_date: revenueDate,
      revenue_memo: revenueMemo || null,
    },
  };
}
