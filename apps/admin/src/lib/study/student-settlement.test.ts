import { describe, expect, it } from "vitest";
import {
  defaultSettlement,
  paymentsFromJson,
  parseAmount,
  parseDate,
  remainLabel,
  settlementFromRow,
  settlementSummary,
  validateSettlementInput,
} from "./student-settlement";

describe("유학생 정산", () => {
  it("기본값은 서비스 금액 30만, 입금 없음, 대행비 · 매출 신고액 각 15만", () => {
    const s = defaultSettlement();
    expect(s).toMatchObject({ service_amount: 300000, payments: [], agency_fee_amount: 150000, revenue_amount: 150000 });
    expect(settlementSummary(s)).toEqual({ paid: 0, remain: 300000, lastPaidOn: null, count: 0 });
    expect(settlementFromRow(null)).toEqual(s);
  });

  it("남은 금액 글 — 남음 · 완납 · 더 받음", () => {
    expect(remainLabel(150000)).toBe("남은 금액 150,000원");
    expect(remainLabel(0)).toBe("완납");
    expect(remainLabel(-50000)).toBe("더 받음 50,000원");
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

  it("DB 입금 내역 — 깨진 줄은 버리고 날짜 순", () => {
    expect(
      paymentsFromJson([
        { date: "2026-12-10", amount: 100000 },
        { date: "2026-11-30", amount: 150000 },
        { date: "bad", amount: 1 },
        { amount: 5 },
        null,
      ])
    ).toEqual([
      { date: "2026-11-30", amount: 150000 },
      { date: "2026-12-10", amount: 100000 },
    ]);
    expect(paymentsFromJson("x")).toEqual([]);
  });

  it("입력 검사 — 나눠 낸 입금 합계와 남은 금액, 다 빈 줄은 버림", () => {
    const res = validateSettlementInput({
      service_amount: "300,000",
      payments: [
        { date: "2026-12-10", amount: "100,000" },
        { date: "", amount: "" },
        { date: "2026-11-30", amount: "150000" },
      ],
      agency_fee_amount: "150000",
      revenue_amount: "150000",
      revenue_date: "",
      revenue_memo: "  ",
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.value.payments.map((p) => p.date)).toEqual(["2026-11-30", "2026-12-10"]);
    expect(res.value.revenue_memo).toBeNull();
    expect(settlementSummary(res.value)).toEqual({ paid: 250000, remain: 50000, lastPaidOn: "2026-12-10", count: 2 });
  });

  it("입력 검사 — 날짜나 금액이 빠진 입금 줄은 몇 번째인지 알린다", () => {
    const base = { service_amount: "300000", agency_fee_amount: "0", revenue_amount: "0", revenue_date: "", revenue_memo: "" };
    expect(validateSettlementInput({ ...base, payments: [{ date: "2026-12-01", amount: "" }] })).toEqual({
      ok: false,
      error: expect.stringContaining("1번째 줄의 금액"),
    });
    expect(validateSettlementInput({ ...base, payments: [{ date: "", amount: "1000" }] })).toEqual({
      ok: false,
      error: expect.stringContaining("1번째 줄의 날짜"),
    });
    expect(validateSettlementInput({ ...base, service_amount: "abc", payments: [] })).toEqual({
      ok: false,
      error: expect.stringContaining("서비스 금액"),
    });
  });
});
