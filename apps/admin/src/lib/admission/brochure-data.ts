/**
 * 모집요강 PDF(베트남어·한국어) — 데이터 로더 + 화면 모델.
 *   요강 1개(대학) → 학과별 한 장. 학과 1개 또는 활성 학과 전부, 학기 1개.
 *   화면은 이 모델만 그린다(문구·포맷은 brochure-lang.ts).
 */

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";
import { expandItem, loadDocCatalog, type DocCatalog, type SpecDocItemRow } from "./spec-doc-items";
import {
  loadDocItemRowsByDepartment,
  loadFormFilesByDepartment,
  loadSpecDepartments,
  loadSpecTerms,
  type BrochureTextVi,
  type SpecDepartment,
  type SpecFormFile,
  type SpecTerm,
} from "./spec-departments";
import { hasHangul, termSortKey } from "./brochure-text";
import { brochureText, type BrochureLang, type BrochureText } from "./brochure-lang";

type Client = SupabaseClient<Database>;

// ── 화면 모델 ─────────────────────────────────────────────────────────

export type BrochureRow = { label: string; value: string };
export type BrochureListItem = { text: string; sub?: string[]; note?: string };
export type BrochureBlock =
  | { type: "rows"; title?: string; rows: BrochureRow[] }
  | { type: "list"; title?: string; items: BrochureListItem[]; ordered?: boolean }
  | { type: "text"; title?: string; text: string }
  | { type: "footnote"; text: string };
export type BrochureSection = { title: string; blocks: BrochureBlock[] };

export type BrochurePage = {
  sdId: string;
  universityName: string;
  departmentName: string;
  termLabel: string;
  courseLabel: string;
  quota: number | null;
  facts: string[];
  intro: string | null;
  sections: BrochureSection[];
};

export type BrochureOption = { value: string; label: string };
export type BrochureModel = {
  specId: string;
  lang: BrochureLang;
  universityNameKo: string;
  logoUrl: string | null;
  term: string | null;
  termOptions: BrochureOption[];
  deptOptions: BrochureOption[];
  dept: string;
  pages: BrochurePage[];
};

// ── 입력 JSON 모양 (느슨하게) ─────────────────────────────────────────

type Elig = {
  age_requirement?: Parameters<BrochureText["age"]>[0];
  education_required?: string;
  gpa_min?: number | null;
  gpa_scale?: string | null;
  korean_proficiency?: {
    topik_min_default?: number | null;
    alternative_paths?: Array<{ type?: string; level?: string; name?: string; description?: string; name_vi?: string; level_vi?: string }>;
    post_admission_requirement?: string | null;
  };
  english_proficiency?: { minimums?: Record<string, number | string> } | null;
  financial_minimum?: Parameters<BrochureText["financial"]>[0];
};
type Tuition = {
  currency?: string;
  unit?: string;
  disclosure_state?: string;
  application_fee?: number | null;
  admission_fee?: number | null;
  tuition_per_semester?: number | null;
  tuition_per_year?: number | null;
  tuition_by_faculty?: Record<string, number>;
  /** 계열별 학비 이름의 베트남어 (KAN-40) */
  tuition_by_faculty_vi?: Record<string, string>;
  dorm_fee?: number | null;
  insurance_per_year?: number | null;
  other_fees?: Array<{ name?: string; name_vi?: string; amount?: number; notes?: string }>;
  payment_method?: string;
  payment_method_vi?: string;
};
type Scholarship = {
  name?: string;
  applies_to?: string;
  condition?: string;
  benefit_type?: string;
  benefit_value?: number | string | null;
  tiered_by_topik?: Record<string, number | string> | null;
  duration?: string | null;
  notes?: string | null;
  name_vi?: string | null;
  condition_vi?: string | null;
  benefit_vi?: string | null;
  duration_vi?: string | null;
  notes_vi?: string | null;
};
type Round = {
  name?: string;
  application_open?: string | null;
  application_close?: string | null;
  document_submission_close?: string | null;
  interview?: string | null;
  interview_period?: [string, string];
  result_announcement?: string | null;
  payment_period?: [string, string];
  visa_certificate_issuance?: [string, string];
};
type Schedule = {
  rounds?: Round[];
  main_enrollment_period?: [string, string];
  additional_enrollment_period?: [string, string];
  orientation?: string | null;
  semester_start?: string | null;
  semester_end?: string | null;
};

const nonEmpty = (o: unknown): o is Record<string, unknown> => !!o && typeof o === "object" && !Array.isArray(o) && Object.keys(o as object).length > 0;
const clean = (s: string | null | undefined): string | null => {
  const t = String(s ?? "").trim();
  return t || null;
};
/** 베트남어 PDF 에 넣을 수 있는 자유 입력(한국어가 섞였으면 뺀다) */
const viOnly = (s: string | null | undefined): string | null => {
  const t = clean(s);
  return t && !hasHangul(t) ? t : null;
};
/** 그 언어판에 넣을 자유 입력 — 한국어판은 원문, 베트남어판은 베트남어 칸(없으면 원문이 한국어가 아닐 때만) */
const local = (t: BrochureText, s: string | null | undefined, vi?: string | null): string | null =>
  t.lang === "ko" ? clean(s) : clean(vi) ?? viOnly(s);
/** 학과별 소개 문구는 베트남어로만 입력받는다 → 한국어판에는 넣지 않는다 */
const copyOf = (sd: SpecDepartment, t: BrochureText): BrochureTextVi => (t.lang === "vi" ? sd.info.brochure_vi ?? {} : {});

// ── 섹션 만들기 ───────────────────────────────────────────────────────

function eligibilityBlocks(sd: SpecDepartment, specElig: Elig | null, t: BrochureText): BrochureBlock[] {
  const { L } = t;
  const e: Elig = (nonEmpty(sd.eligibility) ? (sd.eligibility as Elig) : specElig) ?? {};
  const rows: BrochureRow[] = [];
  const edu = e.education_required ? t.education[e.education_required] : null;
  if (edu) rows.push({ label: L.education, value: edu });
  const gpa = t.gpa(e.gpa_min, e.gpa_scale);
  if (gpa) rows.push({ label: L.gpa, value: gpa });
  const age = t.age(e.age_requirement);
  if (age) rows.push({ label: L.age, value: age });

  const topik = t.topik(e.korean_proficiency?.topik_min_default ?? sd.info.korean_min_topik ?? null);
  const alts = (e.korean_proficiency?.alternative_paths ?? [])
    .map((a) => {
      const base = (a.type && t.altPath[a.type]) || local(t, a.name, a.name_vi) || null;
      if (!base) return null;
      const lv = local(t, a.level, a.level_vi);
      return lv ? `${base} (${lv})` : base;
    })
    .filter((x): x is string => !!x);
  if (topik || alts.length) {
    const parts = [topik, alts.length ? `${L.koreanAlt}: ${alts.join("; ")}` : null].filter(Boolean);
    rows.push({ label: L.korean, value: parts.join("\n") });
  }
  const eng = e.english_proficiency?.minimums;
  if (eng && Object.keys(eng).length) {
    rows.push({ label: L.english, value: Object.entries(eng).map(([k, v]) => `${k.replace(/_/g, " ")} ${v}`).join(" · ") });
  }
  const fin = t.financial(e.financial_minimum);
  if (fin) rows.push({ label: L.financial, value: fin });

  const blocks: BrochureBlock[] = [];
  if (rows.length) blocks.push({ type: "rows", rows });

  if (sd.kind === "language") {
    const lp = sd.info.language_program ?? {};
    const lpRows: BrochureRow[] = [];
    const load = [
      lp.hours_per_week != null ? t.lp.hoursPerWeek(lp.hours_per_week) : null,
      lp.hours_per_semester != null ? t.lp.hoursPerSemester(lp.hours_per_semester) : null,
      lp.weeks_per_semester != null ? t.lp.weeks(lp.weeks_per_semester) : null,
    ].filter(Boolean);
    if (load.length) lpRows.push({ label: L.program, value: load.join(" · ") });
    const sched = local(t, lp.weekly_schedule, lp.weekly_schedule_vi);
    if (sched) lpRows.push({ label: t.lp.schedule, value: sched });
    const visa = local(t, lp.visa_type, lp.visa_type_vi);
    if (visa) lpRows.push({ label: t.lp.visa, value: visa });
    const ext = local(t, lp.visa_extension, lp.visa_extension_vi);
    if (ext) lpRows.push({ label: t.lp.visaExtension, value: ext });
    if (lpRows.length) blocks.push({ type: "rows", title: L.program, rows: lpRows });
  }

  const pref = clean(copyOf(sd, t).preferences);
  if (pref) blocks.push({ type: "text", title: L.preferences, text: pref });
  return blocks;
}

function tuitionBlocks(sd: SpecDepartment, dormDefault: string | null, text: BrochureText): BrochureBlock[] {
  const { L, fmtMoney } = text;
  const t = sd.tuition as Tuition;
  const cur = t.currency || "KRW";
  const rows: BrochureRow[] = [];
  const pending = t.unit === "pending" || t.disclosure_state === "pending_until_acceptance";
  const mainAmount =
    t.unit === "per_year" ? t.tuition_per_year : t.tuition_per_semester ?? sd.info.tuition_per_semester_krw ?? null;
  const mainLabel = text.tuitionUnit[t.unit ?? "per_semester"] ?? text.tuitionUnit.per_semester;
  if (pending) rows.push({ label: L.tuitionTitle, value: L.tuitionPending });
  else if (mainAmount != null) rows.push({ label: mainLabel, value: fmtMoney(mainAmount, cur)! });
  if (!pending && t.unit !== "per_year" && t.tuition_per_year != null) rows.push({ label: text.tuitionUnit.per_year, value: fmtMoney(t.tuition_per_year, cur)! });
  for (const [k, v] of Object.entries(t.tuition_by_faculty ?? {})) {
    const label = text.lang === "vi" ? clean(t.tuition_by_faculty_vi?.[k]) ?? viOnly(k) : k;
    if (label && typeof v === "number") rows.push({ label, value: fmtMoney(v, cur)! });
  }
  if (t.application_fee != null) rows.push({ label: text.fee.application_fee, value: t.application_fee === 0 ? L.free : fmtMoney(t.application_fee, cur)! });
  if (t.admission_fee != null) rows.push({ label: text.fee.admission_fee, value: t.admission_fee === 0 ? L.free : fmtMoney(t.admission_fee, cur)! });
  if (t.insurance_per_year != null) rows.push({ label: text.fee.insurance_per_year, value: fmtMoney(t.insurance_per_year, cur)! });
  if (t.dorm_fee != null) rows.push({ label: text.fee.dorm_fee, value: fmtMoney(t.dorm_fee, cur)! });
  for (const f of t.other_fees ?? []) {
    const name = text.lang === "vi" ? clean(f.name_vi) ?? viOnly(f.name) : clean(f.name);
    if (name && f.amount != null) rows.push({ label: name, value: fmtMoney(f.amount, cur)! });
  }
  const pay = local(text, t.payment_method, t.payment_method_vi);
  if (pay) rows.push({ label: text.fee.payment_method, value: pay });

  const blocks: BrochureBlock[] = [];
  if (rows.length) blocks.push({ type: "rows", title: L.tuitionTitle, rows });

  const sch = (sd.scholarships as Scholarship[]).filter((s) => s && (clean(s.name) || clean(s.condition)));
  const schItems = sch
    .map((s): BrochureListItem => {
        // 베트남어판: 장학금 베트남어 칸만 쓴다. 비어 있으면 그 글은 뺀다(한국어를 섞지 않는다, KAN-39).
        //   혜택값이 글이면 베트남어 문장 틀에 끼우지 않고 혜택 설명(benefit_vi)을 쓴다.
        const vi = text.lang === "vi";
        const freeBenefit = typeof s.benefit_value === "string" && hasHangul(s.benefit_value);
        const benefit = vi
          ? clean(s.benefit_vi) ?? text.scholarshipBenefit(freeBenefit ? { ...s, benefit_value: null } : s)
          : text.scholarshipBenefit(s);
        const sub = [
          vi ? clean(s.condition_vi) : clean(s.condition),
          s.applies_to ? text.appliesTo[s.applies_to] : null,
          vi ? clean(s.duration_vi) : clean(s.duration),
        ].filter((x): x is string => !!x);
        const name = vi ? clean(s.name_vi) : clean(s.name);
        const note = vi ? clean(s.notes_vi) : clean(s.notes);
        return { text: [name, benefit].filter(Boolean).join(" — "), sub, note: note ?? undefined };
    })
    .filter((it) => it.text || (it.sub?.length ?? 0) > 0);
  if (schItems.length) blocks.push({ type: "list", title: L.scholarshipTitle, items: schItems });

  const dorm = clean(copyOf(sd, text).dormitory) ?? dormDefault;
  if (dorm) blocks.push({ type: "text", title: L.dormitoryTitle, text: dorm });
  return blocks;
}

function scheduleBlocks(sd: SpecDepartment, term: SpecTerm | null, t: BrochureText): BrochureBlock[] {
  const { L, fmtDate, fmtRange, schedule: SCHEDULE } = t;
  const blocks: BrochureBlock[] = [];
  const s = (term ? (sd.kind === "language" ? term.schedule_language : term.schedule) : {}) as Schedule;
  const rounds = (s.rounds ?? []).filter(Boolean);
  rounds.forEach((r, i) => {
    const rows: BrochureRow[] = [];
    const add = (label: string, v: string | null) => { if (v) rows.push({ label, value: v }); };
    add(SCHEDULE.application, fmtRange(r.application_open, r.application_close));
    add(SCHEDULE.documents, fmtDate(r.document_submission_close));
    add(SCHEDULE.interview, r.interview_period ? fmtRange(r.interview_period[0], r.interview_period[1]) : fmtDate(r.interview));
    add(SCHEDULE.result, fmtDate(r.result_announcement));
    add(SCHEDULE.payment, r.payment_period ? fmtRange(r.payment_period[0], r.payment_period[1]) : null);
    add(SCHEDULE.visa, r.visa_certificate_issuance ? fmtRange(r.visa_certificate_issuance[0], r.visa_certificate_issuance[1]) : null);
    if (rows.length) blocks.push({ type: "rows", title: t.roundName(r.name, i, rounds.length), rows });
  });
  const common: BrochureRow[] = [];
  const add = (label: string, v: string | null) => { if (v) common.push({ label, value: v }); };
  add(SCHEDULE.enrollment, s.main_enrollment_period ? fmtRange(s.main_enrollment_period[0], s.main_enrollment_period[1]) : null);
  add(SCHEDULE.enrollmentExtra, s.additional_enrollment_period ? fmtRange(s.additional_enrollment_period[0], s.additional_enrollment_period[1]) : null);
  add(SCHEDULE.orientation, fmtDate(s.orientation));
  add(SCHEDULE.semesterStart, fmtDate(s.semester_start));
  add(SCHEDULE.semesterEnd, fmtDate(s.semester_end));
  if (common.length) blocks.push({ type: "rows", rows: common });
  const note = clean(copyOf(sd, t).schedule_note);
  if (note) blocks.push({ type: "text", text: note });
  if (blocks.length) blocks.push({ type: "footnote", text: L.scheduleFootnote });
  return blocks;
}

function documentBlocks(rows: SpecDocItemRow[], catalog: DocCatalog, forms: SpecFormFile[], t: BrochureText): BrochureBlock[] {
  const { L } = t;
  const itemByKey = new Map(catalog.items.map((i) => [i.key, i]));
  const items: BrochureListItem[] = [];
  const seen = new Set<string>();
  for (const r of [...rows].sort((a, b) => a.sort_order - b.sort_order)) {
    const item = itemByKey.get(r.item_key);
    if (!item) continue;
    const ov = r.overrides?.standards ?? {};
    for (const e of expandItem(item, catalog)) {
      const sig = `${e.standard.key}|${e.target ?? ""}`;
      if (seen.has(sig)) continue;
      seen.add(sig);
      const nameOf = (s: { name_vi: string | null; name_ko: string }) => (t.lang === "vi" ? clean(s.name_vi) : null) ?? s.name_ko;
      const target = e.target ? t.target[e.target] ?? null : null;
      let text = nameOf(e.standard);
      if (target) text += ` (${target})`;
      if (e.alternatives.length) text += ` ${L.or} ${e.alternatives.map(nameOf).join(` ${L.or} `)}`;
      const required = r.required !== false && e.required;
      if (!required) text += ` ${L.optional}`;
      const o = ov[e.standard.key] ?? {};
      const within = o.issued_within_days ?? e.standard.issued_within_days;
      const validity = o.validity_days ?? e.standard.validity_days;
      const original = o.original_required ?? e.standard.original_required;
      const conds = [
        within != null ? t.docCond.issuedWithin(within) : null,
        within == null && validity != null ? t.docCond.validity(validity) : null,
        original === true ? t.docCond.original : null,
      ].filter((x): x is string => !!x);
      const guide = t.lang === "ko" ? clean(r.guide_override_ko) : viOnly(r.guide_override_vi);
      items.push({ text, sub: conds.length ? [conds.join(" · ")] : undefined, note: guide ?? undefined });
    }
  }
  const blocks: BrochureBlock[] = [];
  if (items.length) blocks.push({ type: "list", items, ordered: true });
  if (forms.length) {
    const names = forms
      .map((f) => (t.lang === "vi" ? clean(f.name_vi) ?? viOnly(f.name_ko) : f.name_ko))
      .filter((x): x is string => !!x);
    if (names.length) blocks.push({ type: "list", items: names.map((n) => ({ text: `${L.schoolForms}: ${n}` })) });
  }
  return blocks;
}

// ── 로더 ──────────────────────────────────────────────────────────────

export async function loadBrochure(
  supabase: Client,
  specId: string,
  opts: { dept?: string | null; term?: string | null; lang?: BrochureLang }
): Promise<BrochureModel | null> {
  const lang = opts.lang ?? "vi";
  const t = brochureText(lang);
  const { L } = t;
  const { data: spec } = await supabase.from("study_admission_specs").select("id, university_id, eligibility").eq("id", specId).maybeSingle();
  if (!spec) return null;

  const [{ data: uni }, departments, terms, rowsByDept, filesByDept, catalog, { data: offerings }] = await Promise.all([
    supabase.from("universities").select("id, name_ko, name_vi, region_ko, region_vi, logo_url, dormitory_desc_ko, dormitory_desc_vi").eq("id", spec.university_id).maybeSingle(),
    loadSpecDepartments(supabase, specId),
    loadSpecTerms(supabase, specId),
    loadDocItemRowsByDepartment(supabase, specId),
    loadFormFilesByDepartment(supabase, spec.university_id),
    loadDocCatalog(supabase),
    supabase.from("study_offerings").select("department_id, term, intake_quota, status").eq("university_id", spec.university_id).neq("status", "archived"),
  ]);

  const sortedTerms = [...terms].sort((a, b) => termSortKey(b.term) - termSortKey(a.term));
  const term = sortedTerms.find((t) => t.term === opts.term) ?? sortedTerms[0] ?? null;

  const deptParam = opts.dept && departments.some((d) => d.id === opts.dept) ? opts.dept : "all";
  const chosen = deptParam === "all" ? departments.filter((d) => d.is_active) : departments.filter((d) => d.id === deptParam);

  const universityName = (lang === "vi" ? clean(uni?.name_vi) : null) ?? uni?.name_ko ?? "";
  const specElig = nonEmpty(spec.eligibility) ? (spec.eligibility as Elig) : null;
  const dormDefault = clean(lang === "ko" ? uni?.dormitory_desc_ko : uni?.dormitory_desc_vi);

  const quotaOf = (departmentId: number): number | null => {
    if (!term) return null;
    const list = (offerings ?? []).filter((o) => o.department_id === departmentId && o.term === term.term && o.intake_quota != null);
    const pick = list.find((o) => o.status === "published") ?? list[0];
    return pick?.intake_quota ?? null;
  };

  const pages: BrochurePage[] = chosen.map((sd) => {
    const bv = copyOf(sd, t);
    const facts: string[] = [];
    const region = clean(lang === "ko" ? uni?.region_ko : uni?.region_vi);
    if (region) facts.push(`${L.region}: ${region}`);
    if (sd.kind === "regular" && sd.info.years) facts.push(L.years(sd.info.years));
    const faculty = local(t, sd.info.faculty, sd.info.faculty_vi);
    if (faculty) facts.push(faculty);
    const track = local(t, sd.info.track, sd.info.track_vi);
    if (track) facts.push(track);

    const raw: BrochureSection[] = [
      { title: L.secEligibility, blocks: eligibilityBlocks(sd, specElig, t) },
      { title: L.secTuition, blocks: tuitionBlocks(sd, dormDefault, t) },
      { title: L.secSchedule, blocks: scheduleBlocks(sd, term, t) },
      { title: L.secCareer, blocks: clean(bv.career_outlook) ? [{ type: "text", text: clean(bv.career_outlook)! }] : [] },
      { title: L.secStrengths, blocks: clean(bv.school_strengths) ? [{ type: "text", text: clean(bv.school_strengths)! }] : [] },
      { title: L.secDocuments, blocks: documentBlocks(rowsByDept.get(sd.id) ?? [], catalog, filesByDept.get(sd.id) ?? [], t) },
    ];
    return {
      sdId: sd.id,
      universityName,
      departmentName: (lang === "vi" ? clean(sd.name_vi) : null) ?? sd.name_ko,
      termLabel: term ? t.termLabel(term.term) : "",
      courseLabel: sd.kind === "language" ? L.courseLanguage : L.courseRegular,
      quota: quotaOf(sd.department_id),
      facts,
      intro: clean(bv.program_intro),
      sections: raw.filter((s) => s.blocks.length > 0),
    };
  });

  return {
    specId,
    lang,
    universityNameKo: uni?.name_ko ?? "",
    logoUrl: uni?.logo_url ?? null,
    term: term?.term ?? null,
    termOptions: sortedTerms.map((s) => ({ value: s.term, label: `${s.term} · ${t.termLabel(s.term)}` })),
    deptOptions: [
      { value: "all", label: "전체 학과 (활성)" },
      ...departments.map((d) => ({ value: d.id, label: `${d.name_ko}${d.kind === "language" ? " (어학당)" : ""}${d.is_active ? "" : " · 비활성"}` })),
    ],
    dept: deptParam,
    pages,
  };
}
