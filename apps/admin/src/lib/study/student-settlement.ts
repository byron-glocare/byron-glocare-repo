/**
 * 유학생 정산 (KAN-137) — 학생마다 예약금 · 잔금 · 대행비 · 매출의 금액과 날짜.
 *
 * 돈 구조(상품 규칙): 학생 한 명 총액 30만원 = 예약금 15만 + 잔금 15만.
 *   그 가운데 15만 = 베트남 유학센터 서류 발급 대행비, 나머지 15만 = 매출 신고 대상.
 * 직원이 금액 · 날짜를 직접 고친다. 날짜가 비어 있으면 '아직'. 자동 연동 · 세금계산서는 없다.
 * DB: public.study_student_settlements (0087). 줄이 없으면 기본값으로 보여 주고 처음 저장할 때 만든다.
 */

export const SETTLEMENT_DEFAULT_AMOUNT = 150_000;

export type SettlementItemKey = "deposit" | "balance" | "agency_fee" | "revenue";

export type SettlementItem = {
  key: SettlementItemKey;
  label: string;
  /** 날짜 칸이 뜻하는 것 */
  dateLabel: string;
  /** 받은 돈(예약금 · 잔금)인가, 나눈 돈(대행비 · 매출)인가 */
  side: "in" | "split";
};

export const SETTLEMENT_ITEMS: readonly SettlementItem[] = [
  { key: "deposit", label: "예약금", dateLabel: "받은 날", side: "in" },
  { key: "balance", label: "잔금", dateLabel: "받은 날", side: "in" },
  { key: "agency_fee", label: "대행비", dateLabel: "센터에 보낸 날", side: "split" },
  { key: "revenue", label: "매출", dateLabel: "신고한 날", side: "split" },
] as const;

export type StudentSettlement = {
  deposit_amount: number;
  deposit_date: string | null;
  balance_amount: number;
  balance_date: string | null;
  agency_fee_amount: number;
  agency_fee_date: string | null;
  revenue_amount: number;
  revenue_date: string | null;
  memo: string | null;
};

/** DB 에서 고르는 칸 — select 문자열 */
export const SETTLEMENT_SELECT =
  "student_id, deposit_amount, deposit_date, balance_amount, balance_date, agency_fee_amount, agency_fee_date, revenue_amount, revenue_date, memo, updated_at";

export function defaultSettlement(): StudentSettlement {
  return {
    deposit_amount: SETTLEMENT_DEFAULT_AMOUNT,
    deposit_date: null,
    balance_amount: SETTLEMENT_DEFAULT_AMOUNT,
    balance_date: null,
    agency_fee_amount: SETTLEMENT_DEFAULT_AMOUNT,
    agency_fee_date: null,
    revenue_amount: SETTLEMENT_DEFAULT_AMOUNT,
    revenue_date: null,
    memo: null,
  };
}

export function amountOf(s: StudentSettlement, key: SettlementItemKey): number {
  return s[`${key}_amount` as const];
}

export function dateOf(s: StudentSettlement, key: SettlementItemKey): string | null {
  return s[`${key}_date` as const];
}

/** DB 줄(없으면 null) → 화면 값. 없으면 기본값. */
export function settlementFromRow(row: Partial<StudentSettlement> | null | undefined): StudentSettlement {
  const d = defaultSettlement();
  if (!row) return d;
  return {
    deposit_amount: numOr(row.deposit_amount, d.deposit_amount),
    deposit_date: row.deposit_date ?? null,
    balance_amount: numOr(row.balance_amount, d.balance_amount),
    balance_date: row.balance_date ?? null,
    agency_fee_amount: numOr(row.agency_fee_amount, d.agency_fee_amount),
    agency_fee_date: row.agency_fee_date ?? null,
    revenue_amount: numOr(row.revenue_amount, d.revenue_amount),
    revenue_date: row.revenue_date ?? null,
    memo: row.memo ?? null,
  };
}

function numOr(v: unknown, fallback: number): number {
  const n = Number(v);
  return v == null || !Number.isFinite(n) ? fallback : n;
}

/** 받은 돈 합 · 나눈 돈 합 · 차이(받은 − 나눈) · 날짜 빈 항목 수 */
export function settlementSummary(s: StudentSettlement) {
  const received = s.deposit_amount + s.balance_amount;
  const split = s.agency_fee_amount + s.revenue_amount;
  const pending = SETTLEMENT_ITEMS.filter((it) => !dateOf(s, it.key)).length;
  return { received, split, diff: received - split, pending };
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

/** 화면에서 넘어온 값 검사 → DB 에 쓸 값 또는 오류 문구 */
export function validateSettlementInput(
  input: Record<string, unknown>
): { ok: true; value: StudentSettlement } | { ok: false; error: string } {
  const out = defaultSettlement();
  for (const it of SETTLEMENT_ITEMS) {
    const amount = parseAmount(String(input[`${it.key}_amount`] ?? ""));
    if (amount == null) return { ok: false, error: `${it.label} 금액을 0 이상의 원 단위 숫자로 넣어 주세요.` };
    const date = parseDate(String(input[`${it.key}_date`] ?? ""));
    if (date === undefined) return { ok: false, error: `${it.label} ${it.dateLabel}이 올바른 날짜가 아닙니다.` };
    out[`${it.key}_amount` as const] = amount;
    out[`${it.key}_date` as const] = date;
  }
  const memo = String(input.memo ?? "").trim();
  if (memo.length > 1000) return { ok: false, error: "메모는 1000자까지 쓸 수 있습니다." };
  out.memo = memo || null;
  return { ok: true, value: out };
}
