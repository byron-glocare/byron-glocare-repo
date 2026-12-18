"use server";

import { revalidatePath } from "next/cache";

import { createClient, createAdminClient } from "@/lib/supabase/server";
import { isGlocareAdmin } from "@/lib/admin-guard";
import { validateSettlementInput, type SettlementInput } from "@/lib/study/student-settlement";

export type SaveSettlementResult = { ok: true; updatedAt: string } | { ok: false; error: string };

/**
 * 유학생 정산 저장 (KAN-137 · KAN-140) — 서비스 금액 · 입금 내역 · 대행비 · 매출 신고액(날짜 · 메모).
 *   학생당 1줄을 upsert 한다(줄이 없으면 만든다). 입금 내역은 카드에 보이는 그대로 통째로 바꾼다.
 *   글로케어 어드민 전용. 학생 상세의 「정산」 카드가 쓴다.
 */
export async function saveStudentSettlementAction(
  studentId: string,
  input: SettlementInput
): Promise<SaveSettlementResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "로그인이 필요합니다." };
  if (!isGlocareAdmin(user)) return { ok: false, error: "권한이 없습니다." };

  if (!studentId || typeof studentId !== "string") return { ok: false, error: "학생이 올바르지 않습니다." };
  const parsed = validateSettlementInput(input);
  if (!parsed.ok) return parsed;

  const admin = createAdminClient();
  const { data: student } = await admin
    .from("study_managed_students")
    .select("id")
    .eq("id", studentId)
    .maybeSingle();
  if (!student) return { ok: false, error: "학생을 찾을 수 없습니다." };

  const { data, error } = await admin
    .from("study_student_settlements")
    .upsert({ student_id: studentId, ...parsed.value, updated_by: user.id }, { onConflict: "student_id" })
    .select("updated_at")
    .single();
  if (error || !data) return { ok: false, error: error?.message ?? "저장하지 못했습니다." };

  revalidatePath(`/managed-students/${studentId}`);
  revalidatePath("/student-settlements");
  return { ok: true, updatedAt: data.updated_at };
}
