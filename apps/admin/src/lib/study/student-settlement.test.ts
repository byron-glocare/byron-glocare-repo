import { describe, expect, it } from "vitest";
import {
  defaultSettlement,
  parseAmount,
  parseDate,
  settlementFromRow,
  settlementSummary,
  validateSettlementInput,
} from "./student-settlement";

describe("유학생 정산", () => {
  it("기본값은 네 항목 모두 15만원, 날짜 없음 — 받은 돈 30만 = 나눈 돈 30만", () => {
    const s = defaultSettlement();
    expect(settlementSummary(s)).toEqual({ received: 300000, split: 300000, diff: 0, pending: 4 });
    expect(settlementFromRow(null)).toEqual(s);
  });

  it("금액은 쉼표 · 원을 허용하고 음수 · 소수 · 빈칸은 거절", () => {
    expect(parseAmount("150,000원")).toBe(150000);
    expect(parseAmount(" 0 ")).toBe(0);
    expect(parseAmount("")).toBeNull();
    expect(parseAmount("-1")).toBeNull();
    expect(parseAmount("1.5")).toBeNull();
  });

  it("날짜는 빈칸이면 null, 없는 날이면 undefined", () => {
    expect(parseDate("")).toBeNull();
    expect(parseDate("2026-12-18")).toBe("2026-12-18");
    expect(parseDate("2026-02-30")).toBeUndefined();
    expect(parseDate("2026/12/18")).toBeUndefined();
  });

  it("입력 검사 — 고친 금액과 합 차이", () => {
    const res = validateSettlementInput({
      deposit_amount: "150,000",
      deposit_date: "2026-12-01",
      balance_amount: "100000",
      balance_date: "",
      agency_fee_amount: "150000",
      agency_fee_date: "",
      revenue_amount: "150000",
      revenue_date: "",
      memo: "  ",
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.value.deposit_date).toBe("2026-12-01");
    expect(res.value.memo).toBeNull();
    expect(settlementSummary(res.value)).toMatchObject({ received: 250000, split: 300000, diff: -50000, pending: 3 });
  });

  it("입력 검사 — 잘못된 금액은 항목 이름으로 알린다", () => {
    const res = validateSettlementInput({ deposit_amount: "abc" });
    expect(res).toEqual({ ok: false, error: expect.stringContaining("예약금") });
  });
});
