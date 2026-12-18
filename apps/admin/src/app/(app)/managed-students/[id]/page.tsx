import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Circle, Download, FileText } from "lucide-react";

import { createAdminClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { dash, formatDate, formatDateTime } from "@/lib/format";
import {
  extOf,
  resolveDocKinds,
  submissionFileName,
} from "@/lib/admission/submission-file-naming";
import { ReassignCenter } from "./reassign-center";
import { StudentCloseButton } from "./student-close-button";
import { docProgress, fetchStudentDocStatus } from "@/lib/admission/call-student-documents";
import { termLabelKo } from "@/lib/study/term-label";
import { DocPreviewProvider, PreviewButton, type PreviewDoc } from "./doc-preview";
import { StudentSettlementCard } from "@/components/student-settlement-editor";
import { SETTLEMENT_SELECT, settlementFromRow } from "@/lib/study/student-settlement";

export const dynamic = "force-dynamic";

const STUDENT_FILES_BUCKET = "student-files";

const VISA_LABEL: Record<string, string> = {
  "D-4": "D-4",
  "D-2": "D-2",
  none: "없음",
  other: "기타",
};
const LOC_LABEL: Record<string, string> = {
  VN: "베트남",
  KR: "한국",
  other: "기타",
};

function bytes(n: number | null): string {
  if (!n) return "—";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export default async function ManagedStudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const admin = createAdminClient();

  const { data: student } = await admin
    .from("study_managed_students")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!student) notFound();
  // 지원별 서류 현황 — abroad 내부 API(센터 화면과 같은 계산). 다른 조회와 동시에 돌린다. 실패하면 null.
  const docStatusPromise = fetchStudentDocStatus([id]);

  const [{ data: org }, { data: files }, { data: finals }, { data: centers }] =
    await Promise.all([
    student.org_id
      ? admin
          .from("study_center_orgs")
          .select("name_ko, name_vi, study_center_id")
          .eq("id", student.org_id)
          .maybeSingle()
      : Promise.resolve({
          data: null as {
            name_ko: string;
            name_vi: string;
            study_center_id: number | null;
          } | null,
        }),
    admin
      .from("study_student_submission_files")
      .select("id, doc_key, file_path, file_name, size_bytes, created_at")
      .eq("student_id", id)
      .order("created_at", { ascending: false }),
    admin
      .from("study_student_final_docs")
      .select("id, doc_name, file_path, file_name, size_bytes, submitted_at")
      .eq("student_id", id)
      .not("submitted_at", "is", null)
      .order("submitted_at", { ascending: false }),
    admin
      .from("study_centers")
      .select("id, name_ko, name_vi, active")
      .order("name_vi"),
  ]);
  // 어드민은 숨김 센터도 고를 수 있어야 한다 (예: 비활성 센터로 잘못 등록된 학생 이관).
  // 목록에서 빼는 대신 "(숨김)" 으로 표시만 한다.
  const centerOptions = (centers ?? []).map((c) => ({
    id: c.id,
    name: `${c.name_ko || c.name_vi}${c.active ? "" : " (숨김)"}`,
  }));

  // 지원 내역 (B2C 셀프·센터 공통) — 대학/학과/학기/상태
  const { data: apps } = await admin
    .from("study_applications")
    .select(
      "id, admission_spec_id, target_department_label, status, priority, term, created_at"
    )
    .eq("student_id", id)
    .order("created_at", { ascending: false });
  const appSpecIds = Array.from(
    new Set((apps ?? []).map((a) => a.admission_spec_id).filter(Boolean))
  );
  const { data: appSpecs } =
    appSpecIds.length > 0
      ? await admin
          .from("study_admission_specs")
          .select("id, university_id, term")
          .in("id", appSpecIds)
      : { data: [] as Array<{ id: string; university_id: number; term: string }> };
  const specById = new Map((appSpecs ?? []).map((s) => [s.id, s]));
  const appUniIds = Array.from(
    new Set((appSpecs ?? []).map((s) => s.university_id))
  );
  const { data: appUnis } =
    appUniIds.length > 0
      ? await admin
          .from("universities")
          .select("id, name_ko")
          .in("id", appUniIds)
      : { data: [] as Array<{ id: number; name_ko: string }> };
  const appUniName = new Map((appUnis ?? []).map((u) => [u.id, u.name_ko]));
  const appRows = (apps ?? []).map((a) => {
    const sp = specById.get(a.admission_spec_id);
    return {
      id: a.id,
      priority: a.priority ?? null,
      university: sp ? appUniName.get(sp.university_id) ?? "—" : "—",
      dept: a.target_department_label ?? "—",
      term: a.term || sp?.term || "",
      status: a.status,
    };
  });

  // 다운로드 파일명에 쓰는 대표 지원 — 1지망 우선, 없으면 가장 먼저 만든 것.
  // 제출서류는 지원 대학끼리 공유되므로 파일마다 대학을 나누지 않고 대표 1건을 쓴다.
  const primaryApp = [...appRows].sort((a, b) => {
    const pa = a.priority ?? 99;
    const pb = b.priority ?? 99;
    return pa - pb;
  })[0];
  const nameBase = {
    studentName: student.name as string,
    universityNameKo: primaryApp?.university === "—" ? null : primaryApp?.university ?? null,
    departmentName: primaryApp?.dept === "—" ? null : primaryApp?.dept ?? null,
    term: primaryApp?.term || null,
  };

  // 업로드 서류의 '서류 종류' — doc_key(std::…) 를 요강에 등록된 서류 이름으로 푼다
  const docKinds = await resolveDocKinds(
    admin,
    (files ?? []).map((f) => f.doc_key)
  );

  // 다운로드용 서명 URL (1시간). download 옵션으로 규칙 파일명으로 내려가게 한다 —
  // 업로드 원본 이름(`Lan - Hộ chiếu.pdf`)은 대학에 그대로 보낼 수 없다.
  const signed = await Promise.all(
    (files ?? []).map(async (f) => {
      const kind = f.doc_key ? docKinds.get(f.doc_key) ?? null : null;
      const downloadName = submissionFileName({
        ...nameBase,
        docLabel: kind?.label ?? f.doc_key ?? "제출서류",
        ext: extOf(f.file_name),
      });
      const { data } = await admin.storage
        .from(STUDENT_FILES_BUCKET)
        .createSignedUrl(f.file_path, 60 * 60, { download: downloadName });
      return { ...f, url: data?.signedUrl ?? null, kindLabel: kind?.label ?? null, downloadName };
    })
  );
  const signedFinals = await Promise.all(
    (finals ?? []).map(async (f) => {
      const downloadName = submissionFileName({
        ...nameBase,
        docLabel: f.doc_name || "작성서류",
        ext: extOf(f.file_name),
      });
      const { data } = await admin.storage
        .from(STUDENT_FILES_BUCKET)
        .createSignedUrl(f.file_path, 60 * 60, { download: downloadName });
      return { ...f, url: data?.signedUrl ?? null, downloadName };
    })
  );

  // 정보 입력 화면의 파일 항목(사진·서명 등) — 제출서류 목록에는 없지만 학생이 올린 문서라 미리보기에 같이 넣는다.
  const [{ data: fileTypes }, { data: dataValues }] = await Promise.all([
    admin
      .from("study_student_data_types")
      .select("key, label_ko, input_type, sort_order")
      .in("input_type", ["file", "signature"]),
    admin
      .from("study_student_data_values")
      .select("data_type_key, value")
      .eq("student_id", id),
  ]);
  const fileTypeByKey = new Map((fileTypes ?? []).map((t) => [t.key, t]));
  // 한국 비자 불허 이력 (KAN-38) — 지원 가능 여부를 가르는 정보라 기본 정보에 눈에 띄게
  const dataValueOf = (key: string) => (dataValues ?? []).find((v) => v.data_type_key === key)?.value;
  const visaRefused = dataValueOf("korea_visa_history") === "yes";
  const visaRefusalReason = typeof dataValueOf("korea_visa_refusal_reason") === "string" ? (dataValueOf("korea_visa_refusal_reason") as string) : null;
  const hasVisaRefusalDoc = !!dataValueOf("korea_visa_refusal_doc");
  const attachments = (dataValues ?? [])
    .flatMap((v) => {
      const t = fileTypeByKey.get(v.data_type_key);
      const o = v.value as { path?: unknown; file_name?: unknown } | null;
      if (!t || !o || typeof o !== "object" || typeof o.path !== "string") return [];
      // 경로의 학생 구간이 이 학생인 것만 (org/학생/...)
      if (o.path.split("/")[1] !== id) return [];
      return [
        {
          key: t.key,
          label: t.label_ko,
          path: o.path,
          fileName: typeof o.file_name === "string" ? o.file_name : o.path.split("/").pop() ?? "file",
          sort: t.sort_order ?? 0,
        },
      ];
    })
    .sort((a, b) => a.sort - b.sort);

  // 미리보기용 서명 URL — download 옵션 없이(브라우저 안에서 열리게), 한 번에 발급
  const previewPaths = [
    ...signed.map((f) => f.file_path),
    ...signedFinals.map((f) => f.file_path),
    ...attachments.map((a) => a.path),
  ];
  const { data: previewSigned } =
    previewPaths.length > 0
      ? await admin.storage.from(STUDENT_FILES_BUCKET).createSignedUrls(previewPaths, 60 * 60)
      : { data: [] as { path: string | null; signedUrl: string }[] };
  const previewUrlByPath = new Map(
    (previewSigned ?? []).map((s) => [s.path ?? "", s.signedUrl || null])
  );
  const previewDocs: PreviewDoc[] = [
    ...signed.map((f) => ({
      key: `sub:${f.id}`,
      group: "업로드한 제출서류",
      label: f.kindLabel ?? "종류 미지정",
      fileName: f.file_name,
      url: previewUrlByPath.get(f.file_path) ?? null,
    })),
    ...signedFinals.map((f) => ({
      key: `final:${f.id}`,
      group: "최종 제출 서류",
      label: f.doc_name,
      fileName: f.file_name,
      url: previewUrlByPath.get(f.file_path) ?? null,
    })),
    ...attachments.map((a) => ({
      key: `data:${a.key}`,
      group: "정보 입력 첨부",
      label: a.label,
      fileName: a.fileName,
      url: previewUrlByPath.get(a.path) ?? null,
    })),
  ];

  const orgName =
    org?.name_ko ||
    org?.name_vi ||
    (student.source === "self" ? "본사 직접 (B2C)" : "—");
  const info: { label: string; value: string }[] = [
    { label: "유학센터", value: orgName },
    { label: "생년월일", value: dash(formatDate(student.dob)) },
    { label: "전화", value: dash(student.phone) },
    { label: "이메일", value: dash(student.email) },
    {
      label: "TOPIK",
      value: student.topik_level ? `${student.topik_level}급` : "—",
    },
    {
      label: "비자",
      value: student.current_visa
        ? VISA_LABEL[student.current_visa] ?? student.current_visa
        : "—",
    },
    {
      label: "위치",
      value: student.location
        ? LOC_LABEL[student.location] ?? student.location
        : "—",
    },
    { label: "등록일", value: formatDateTime(student.created_at) },
  ];

  // 정산(KAN-137) — 학생당 1줄. 줄이 없으면 기본 금액. 테이블이 아직 없으면(0087 미실행) 카드에 알린다.
  const { data: settlementRow, error: settlementError } = await admin
    .from("study_student_settlements")
    .select(SETTLEMENT_SELECT)
    .eq("student_id", id)
    .maybeSingle();

  const docMap = await docStatusPromise;
  const docStatus = docMap ? docMap.get(id) ?? { studentId: id, applications: [] } : null;
  const docApps = docStatus?.applications ?? [];

  return (
    <>
      <PageHeader
        title={student.name}
        description="유학생 상세 — 서류 조회 · 유학센터 배정 변경"
        breadcrumbs={[
          { href: "/managed-students", label: "유학생" },
          { label: student.name },
        ]}
        actions={
          <div className="flex items-center gap-2">
            {student.closed_at ? (
              <Badge variant="secondary">{formatDate(student.closed_at)} 종료</Badge>
            ) : null}
            <StudentCloseButton studentId={id} name={student.name} closed={!!student.closed_at} />
          </div>
        }
      />
      <DocPreviewProvider docs={previewDocs}>
      <div className="p-6 space-y-6">
        <Card>
          <CardHeader className="flex-row items-center justify-between gap-3">
            <CardTitle className="text-base">기본 정보</CardTitle>
            <ReassignCenter
              studentId={id}
              currentStudyCenterId={org?.study_center_id ?? null}
              centers={centerOptions}
            />
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
              {info.map((i) => (
                <div key={i.label}>
                  <dt className="text-xs text-muted-foreground">{i.label}</dt>
                  <dd className="mt-0.5 text-sm">{i.value}</dd>
                </div>
              ))}
            </dl>
            {visaRefused ? (
              <div className="mt-4 rounded-md border border-destructive/40 bg-destructive/5 p-3">
                <div className="text-sm font-medium text-destructive">한국 비자 신청 이력 있음</div>
                <p className="mt-1 whitespace-pre-wrap text-sm">
                  {visaRefusalReason ? `불허 사유: ${visaRefusalReason}` : "불허 사유가 입력되지 않았습니다."}
                </p>
                {hasVisaRefusalDoc ? (
                  <p className="mt-1 text-xs text-muted-foreground">불허 서류 사진은 아래 「업로드한 제출서류」의 미리보기에서 볼 수 있습니다.</p>
                ) : null}
              </div>
            ) : null}
            {student.notes ? (
              <div className="mt-4">
                <dt className="text-xs text-muted-foreground">메모</dt>
                <dd className="mt-0.5 whitespace-pre-wrap text-sm">
                  {student.notes}
                </dd>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">정산</CardTitle>
          </CardHeader>
          <CardContent>
            {settlementError ? (
              <p className="text-sm text-destructive">
                정산 정보를 불러오지 못했습니다: {settlementError.message}
              </p>
            ) : (
              <StudentSettlementCard
                studentId={id}
                initial={settlementFromRow(settlementRow)}
                saved={!!settlementRow}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">지원 내역</CardTitle>
          </CardHeader>
          <CardContent>
            {appRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">지원 내역이 없습니다.</p>
            ) : (
              <ul className="divide-y">
                {appRows.map((a) => (
                  <li
                    key={a.id}
                    className="flex items-center justify-between gap-3 py-2 first:pt-0"
                  >
                    <div className="min-w-0">
                      <span className="text-sm font-medium">{a.university}</span>
                      <span className="ml-2 text-sm text-muted-foreground">
                        {a.dept}
                        {a.term ? ` · ${a.term}` : ""}
                      </span>
                    </div>
                    <Badge variant="secondary">{a.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* 지원별 서류 현황 — 대학마다 필요한 서류와 완료/미완 (2026-10-30 학생관리업무 반영 4) */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">지원별 서류 현황</CardTitle>
          </CardHeader>
          <CardContent>
            {!docStatus ? (
              <p className="text-sm text-muted-foreground">서류 현황을 불러오지 못했습니다. 잠시 후 새로고침해 주세요.</p>
            ) : docApps.length === 0 ? (
              <p className="text-sm text-muted-foreground">지원 내역이 없습니다.</p>
            ) : (
              <div className="space-y-4">
                {docApps.map((a) => {
                  const p = docProgress(a);
                  const issuedReq = a.issued.filter((d) => d.required);
                  const issuedDone = issuedReq.filter((d) => d.uploaded).length;
                  const formsDone = a.forms.filter((f) => f.status === "submitted").length;
                  return (
                    <div key={a.appId} className="rounded-md border border-border">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border bg-muted/30 px-3 py-2">
                        <span className="text-sm font-medium">{a.label}</span>
                        <span className="text-xs text-muted-foreground">{termLabelKo(a.term)}</span>
                        <span className="ml-auto text-xs tabular-nums">
                          <span className={p.done === p.total && p.total > 0 ? "font-semibold text-emerald-600" : "font-semibold"}>
                            {p.done}/{p.total}
                          </span>
                          <span className="text-muted-foreground">
                            {" "}
                            완료 · 필수 발급서류 {issuedDone}/{issuedReq.length} · 작성서류 {formsDone}/{a.forms.length}
                          </span>
                        </span>
                      </div>
                      <div className="grid gap-x-6 gap-y-1 p-3 sm:grid-cols-2">
                        <DocList
                          title="발급서류 (업로드)"
                          items={a.issued.map((d) => ({
                            name: d.name + (d.required ? "" : " (선택)"),
                            done: d.uploaded,
                            note: d.uploaded ? null : "미업로드",
                          }))}
                        />
                        <DocList
                          title="작성서류 (최종 제출)"
                          items={a.forms.map((f) => ({
                            name: f.name,
                            done: f.status === "submitted",
                            note: f.status === "uploaded" ? "완성본 올림 · 미제출" : f.status === "none" ? "미작성" : null,
                          }))}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between gap-3">
            <CardTitle className="text-base">업로드한 제출서류</CardTitle>
            <div className="flex items-center gap-2">
              <PreviewButton label={`전체 미리보기 (${previewDocs.length})`} />
              {signed.length > 0 || signedFinals.length > 0 ? (
                <a
                  href={`/managed-students/${id}/download-all`}
                  className={buttonVariants({ variant: "default", size: "sm" })}
                >
                  <Download className="size-3.5" />
                  전체 다운로드 (zip)
                </a>
              ) : null}
            </div>
          </CardHeader>
          <CardContent>
            {signed.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                업로드된 서류가 없습니다.
              </p>
            ) : (
              <div className="divide-y divide-border rounded-md border border-border">
                {signed.map((f, i) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-3 p-3"
                  >
                    <div className="flex min-w-0 items-start gap-2">
                      <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 space-y-0.5">
                        {/* 서류 종류 = 모집요강에 등록된 서류 이름 */}
                        <div className="truncate text-sm font-medium">
                          {f.kindLabel ?? (
                            <span className="text-muted-foreground">
                              종류 미지정{f.doc_key ? ` (${f.doc_key})` : ""}
                            </span>
                          )}
                        </div>
                        <div className="truncate text-xs text-muted-foreground">
                          업로드 파일명: {f.file_name}
                        </div>
                        <div className="truncate text-xs text-muted-foreground">
                          다운로드 파일명:{" "}
                          <span className="font-medium text-foreground">
                            {f.downloadName}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {bytes(f.size_bytes)} · {formatDate(f.created_at)}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                    <PreviewButton index={i} />
                    {f.url ? (
                      <a
                        href={f.url}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                        })}
                      >
                        <Download className="size-3.5" />
                        다운로드
                      </a>
                    ) : (
                      <span className="text-xs text-destructive">링크 오류</span>
                    )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 최종 제출된 작성서류 (수정본 업로드 + 최종 제출 완료) */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">최종 제출 서류</CardTitle>
          </CardHeader>
          <CardContent>
            {signedFinals.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                유학센터에서 ‘최종 제출’한 작성서류가 아직 없습니다.
              </p>
            ) : (
              <div className="divide-y divide-border rounded-md border border-border">
                {signedFinals.map((f, i) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-3 p-3"
                  >
                    <div className="flex min-w-0 items-start gap-2">
                      <FileText className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                      <div className="min-w-0 space-y-0.5">
                        <div className="truncate text-sm font-medium">
                          {f.doc_name}
                        </div>
                        <div className="truncate text-xs text-muted-foreground">
                          업로드 파일명: {f.file_name}
                        </div>
                        <div className="truncate text-xs text-muted-foreground">
                          다운로드 파일명:{" "}
                          <span className="font-medium text-foreground">
                            {f.downloadName}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {bytes(f.size_bytes)} · 제출 {formatDate(f.submitted_at)}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                    <PreviewButton index={signed.length + i} />
                    {f.url ? (
                      <a
                        href={f.url}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                        })}
                      >
                        <Download className="size-3.5" />
                        다운로드
                      </a>
                    ) : (
                      <span className="text-xs text-destructive">링크 오류</span>
                    )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Link
          href="/managed-students"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          ← 목록으로
        </Link>
      </div>
      </DocPreviewProvider>
    </>
  );
}

function DocList({ title, items }: { title: string; items: { name: string; done: boolean; note: string | null }[] }) {
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-muted-foreground">{title}</p>
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">없음</p>
      ) : (
        <ul className="space-y-0.5">
          {items.map((it, i) => (
            <li key={i} className="flex items-start gap-1.5 text-sm">
              {it.done ? (
                <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" aria-label="완료" />
              ) : (
                <Circle className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/60" aria-label="미완" />
              )}
              <span className={it.done ? "" : "text-muted-foreground"}>
                {it.name}
                {it.note ? <span className="ml-1 text-[11px] text-amber-600">{it.note}</span> : null}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
