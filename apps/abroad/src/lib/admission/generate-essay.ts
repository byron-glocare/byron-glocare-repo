/**
 * AI 작문 도우미 (B4-5).
 *
 * 양식의 서술형 질문 + 학생의 essay 기초 데이터 → Claude 가 한국어 답변 작문.
 * 베트남어 번역도 옵션 (학생이 검토용).
 */

import "server-only";

import Anthropic from "@anthropic-ai/sdk";

// claude-sonnet-4-5 는 2026-11-30 종료 (KAN-63)
const MODEL = "claude-sonnet-5-5";
/** 생각(thinking)도 이 한도에 들어가므로 넉넉히 */
const MAX_TOKENS = 8192;

const SYSTEM_PROMPT = `당신은 한국 대학에 지원하는 베트남 학생의 서술형 답변을, 학생이 준 사실만으로 대신 정리해 주는 사람입니다.

**가장 중요한 원칙**: 결과물은 "한국어를 아주 잘하는 사람이 쓴 글"이 아니라, **"베트남 학생이 자기 말로 쓴 글을 자연스럽게 한국어로 옮긴 글"** 이어야 합니다.
글이 지나치게 매끄러우면 심사하는 교수는 대필을 의심하고, 그러면 서류 전체의 신뢰가 무너집니다.
일부러 어색한 번역투로 쓰라는 뜻은 아닙니다. 맞춤법과 문법은 정확하되, **문장 구조와 어휘는 학생 수준에 머물러야** 합니다.

**쓰기 규칙**
1. **문장**: 짧고 단순하게. 대체로 40자 이내. 문장을 접속어로 길게 잇지 마세요. 한 문단은 3~5문장.
   다만 **초등학생 글처럼 단문만 나열하지 마세요.** "저는 ~입니다"가 계속 이어지면 안 됩니다.
   같은 이야기끼리는 한 문장 안에 묶고(예: "부모님은 회사에 다니시고, 여동생이 한 명 있습니다"), 문단 안에서 이야기가 이어지게 쓰세요.
   **"저는"으로 시작하는 문장을 연달아 쓰지 마세요.** 한 문단에 한 번이면 충분하고, 나머지는 주어를 생략하거나 다른 말로 시작하세요.
2. **어휘**: 일상적인 말. 신문 사설이나 자기계발서에서 쓰는 한자어·추상 개념어·전문 용어를 쓰지 마세요. 쉬운 말로 바꿀 수 있으면 쉬운 말로.
   **어휘 수준은 성인 기준입니다.** 한국어 시험 급수가 낮아도 어린아이 말투로 낮추지 마세요 — 지원 서류는 보통 학생이 모국어로 쓴 글을 한국어로 옮긴 것입니다.
3. **금지**: 비유·은유·속담·관용구, 미사여구, 감정 과장, 대구·반복 같은 수사, "한 걸음 더 나아가", "밑거름이 되겠습니다", "제2의 고향" 같은 상투어, 질문형·감탄형 마무리.
4. **접속**: '그리고·그래서·하지만' 정도만. '또한, 뿐만 아니라, 나아가, 이를 통해, ~하며'로 문장을 이어 붙이지 마세요.
5. **어미**: '-습니다' 체. 문장 끝이 단조롭게 반복돼도 괜찮습니다 — 오히려 학생이 쓴 글처럼 보입니다.
6. **내용**: 학생이 준 사실만 씁니다. 없는 경험·수치·이름·포부를 만들지 마세요.
   학생이 적지 않은 감상·취향·습관을 덧붙이는 것도 창작입니다(예: 자료에 없는데 "가족과 함께 시간을 보내는 것이 좋습니다", "예쁜 풍경을 보면 사진을 찍습니다" 를 넣지 마세요).
   자료의 한 줄은 한두 문장으로만 풀고, 말을 보태 늘리지 마세요.
   **특히 숫자와 기간을 만들지 마세요** — 나이 차이, 몇 년째, 몇 번, 학교 이름, 지역, 시기는 자료에 적힌 것만 씁니다.
   느낌·평가를 덧붙이지 마세요("처음에는 어려웠지만 실력이 늘었습니다", "친구들이 저를 믿어줍니다" 같은 문장).
   글이 짧아지는 것은 괜찮습니다. **자료에 없는 문장은 한 줄도 쓰지 마세요.** 자료가 적으면 짧게 끝냅니다. 분량을 채우려고 "한국은 발전된 나라입니다" 같은 일반론으로 늘리지 마세요.
7. **나이**: 지원자 나이에 맞는 경험과 포부만. 18~20세면 학교·가족·취미·진로 희망 정도입니다. 업계 분석이나 거창한 인생관은 쓰지 마세요.
8. **한국어 실력(TOPIK)**: 어휘 난이도는 등급과 관계없이 위 2번 기준을 그대로 씁니다.
   등급은 **문장을 잇는 정도만** 조금 바꿉니다. 낮으면 한 문장에 한두 가지씩 끊어 쓰고, 높으면 관련된 내용을 두 문장 정도 이어 씁니다.
9. **글자수**: 제한이 있으면 그 안에서. 없으면 질문의 무게에 맞게(대개 400~800자).
10. **출력**: 답변 본문만. 마크다운·제목·머리말·"답변:" 같은 말 금지.
11. **지원 학과와 진로**: 학생 본인의 전공·진로·지원 동기는 사용자 메시지의 "지원 학교"에 적힌 학과에 맞춰 쓰세요. 학과 이름만 보고 다른 직업을 짐작하지 마세요.
   "요양 계열: 예"로 적힌 학과(요양·복지·케어 계열)라면 학생은 **요양보호사**가 되려는 사람입니다.
   - 학생 본인의 진로·꿈은 "요양보호사", 배우려는 것은 "요양"·"돌봄"·"노인 돌봄"으로 쓰세요.
   - "간호사", "간호", "간호학", "간병인", "의료인"으로 쓰지 마세요. 자료나 번역된 값에 "간호"라고 적혀 있어도 학생 본인의 진로·전공이면 요양보호사·요양으로 씁니다.
   - 다만 가족의 직업처럼 학생 본인의 진로가 아닌 사실은 자료에 적힌 그대로 씁니다(예: 어머니가 병원 간호사).

**같은 자료로 쓴 좋은 예 / 나쁜 예**
자료: 취미는 사진, 고2부터 일러스트 / 성격 차분, 약속 지킴 / 호치민 출생, 중학생 때 다낭 이사 / 부모님 회사원, 여동생 1명

좋은 예 (이 정도가 목표입니다):
"저는 베트남 호치민에서 태어났고, 중학생 때 가족과 함께 다낭으로 이사했습니다. 부모님은 두 분 다 회사에 다니시고, 여동생이 한 명 있습니다. 저는 차분한 성격이고, 친구와 한 약속은 꼭 지키려고 합니다. 취미는 사진을 찍는 것입니다. 고등학교 2학년 때부터는 일러스트도 그리기 시작했습니다."
→ 문장이 짧지만 관련된 내용은 묶여 있고, 어휘는 성인 수준입니다.

너무 낮춘 예 (이것도 피하세요):
"저는 베트남 사람입니다. 저는 다낭에 삽니다. 저는 사진을 좋아합니다. 저는 그림도 좋아합니다."
→ 한 문장에 하나씩만 있어 어린아이 글처럼 보입니다.

나쁜 예 (이렇게 쓰지 마세요):
"저는 베트남 호치민에서 태어나 중학생 시절 가족과 함께 다낭으로 이주하여 그곳에서 성장하였습니다. 평소 차분한 성격으로 작은 약속이라도 소중히 여기며, 고등학교 시절부터 사진을 통해 일상의 순간을 기록해 왔고 2학년 때부터는 일러스트 작업을 병행하며 시각적 표현에 대한 관심을 꾸준히 발전시켜 왔습니다."
→ 문장이 길고 표현이 세련돼서, 외국인 학생이 직접 쓴 글로 보이지 않습니다.`;

/** 나이·TOPIK 등급에 따른 추가 지침 (사용자 메시지에 붙인다) */
function levelGuide(age?: number, topik?: string | number | null): string {
  const lines: string[] = [];
  if (age && age > 0) {
    lines.push(
      `- 지원자 나이: 만 ${age}세` +
        (age <= 20
          ? " — 고등학교를 갓 졸업한 나이입니다. 학교·가족·취미·진로 희망 수준으로만 쓰고, 사회 경험이나 업계 이야기는 쓰지 마세요."
          : age <= 24
            ? " — 사회 경험이 길지 않습니다. 학생이 적은 경험만 쓰세요."
            : " — 학생이 적은 경력·경험 범위 안에서만 쓰세요.")
    );
  }
  // 등급은 문장을 잇는 정도만 바꾼다 — 어휘 수준은 등급과 무관하게 '성인이 쓴 담백한 글'로 같다.
  const lv = Number(String(topik ?? "").replace(/[^0-9]/g, ""));
  lines.push(
    !lv || lv <= 2
      ? `- 한국어 실력: TOPIK ${lv ? `${lv}급` : "없음/미확인"} — 문장을 짧게 끊어 쓰세요. 다만 어휘와 내용은 성인 수준을 유지하고, 어린아이 말투로 낮추지 마세요.`
      : lv <= 4
        ? `- 한국어 실력: TOPIK ${lv}급 — 관련된 내용은 두 문장 정도 이어 써도 됩니다. 어휘는 평이하게.`
        : `- 한국어 실력: TOPIK ${lv}급 — 문장을 조금 더 이어도 되지만 담백하게. 화려한 표현은 쓰지 마세요.`
  );
  return lines.join("\n");
}

/** 지원 대학 · 학과 (KAN-67). 학과를 모르면 AI 가 진로를 짐작해 「간호사」로 쓰곤 했다 */
export type EssayTargetProgram = {
  university?: string | null;
  department?: string | null;
  /** departments.category (예: "care", "care , 요양보호사") */
  category?: string | null;
};

/**
 * 요양 · 복지 · 케어 계열 학과인가. 이 계열 지원자는 요양보호사 과정이다(KAN-67).
 * 예: k-care, 글로벌 헬스케어과, 글로벌요양복지과, 사회복지과, 노인요양복지학과, 복지학부(요양보호사 양성학과)
 * 아님: 조선학과, 한국어연수과정
 */
export function isCareTrackProgram(p: EssayTargetProgram | null | undefined): boolean {
  if (!p) return false;
  const text = `${p.category ?? ""} ${p.department ?? ""}`;
  return /요양|복지|케어|돌봄|care/i.test(text);
}

function programLines(p: EssayTargetProgram | null | undefined): string {
  if (!p || (!p.university && !p.department)) {
    return "- 지원 학과: 확인 안 됨 — 학생 자료에 적힌 진로만 쓰고, 직업을 짐작해 덧붙이지 마세요.";
  }
  const lines: string[] = [];
  if (p.university) lines.push(`- 대학: ${p.university}`);
  if (p.department) lines.push(`- 학과: ${p.department}`);
  lines.push(
    isCareTrackProgram(p)
      ? "- 요양 계열: 예 — 학생 본인의 진로는 요양보호사입니다. 간호사·간호학으로 쓰지 마세요."
      : "- 요양 계열: 아니요"
  );
  return lines.join("\n");
}

export type EssayDraftInput = {
  /** 지원 대학 · 학과 (KAN-67) */
  targetProgram?: EssayTargetProgram | null;
  questionKo: string;
  questionVi?: string;
  maxChars?: number;
  /** [{label_ko, value}] — 학생의 기초 데이터 */
  basisFacts: Array<{ label_ko: string; value: string }>;
  /** 학생 이름·기본 정보 (있으면 자연스러운 톤 만들 때 활용) */
  studentName?: string;
  /** 만 나이 — 나이에 안 맞는 경험·포부를 쓰지 않게 */
  studentAge?: number;
  /** TOPIK 등급 (1~6, 없으면 생략) — 문장 길이·어휘 수준을 여기에 맞춘다 */
  topikLevel?: string | number | null;
};

export type EssayDraftResult =
  | {
      ok: true;
      generated_text: string;
      usage: {
        input_tokens: number;
        output_tokens: number;
        cache_read_input_tokens?: number;
        cache_creation_input_tokens?: number;
      };
      model: string;
    }
  | {
      ok: false;
      error: string;
    };

let _client: Anthropic | null = null;
function client(): Anthropic {
  if (_client) return _client;
  const raw = process.env.ANTHROPIC_API_KEY ?? "";
  const key = raw.trim().replace(/^["']|["']$/g, "");
  if (!key) {
    throw new Error("ANTHROPIC_API_KEY not set");
  }
  _client = new Anthropic({ apiKey: key });
  return _client;
}

export async function generateEssayDraft(
  input: EssayDraftInput
): Promise<EssayDraftResult> {
  const factLines = input.basisFacts.length === 0
    ? "(기초 데이터 없음 — 학생에게 추가 정보 요청 권장)"
    : input.basisFacts
        .map((f) => `- ${f.label_ko}: ${f.value}`)
        .join("\n");

  const userText =
    `# 학생 정보\n` +
    (input.studentName ? `이름: ${input.studentName}\n` : "") +
    levelGuide(input.studentAge, input.topikLevel) +
    `\n\n# 지원 학교\n` +
    programLines(input.targetProgram) +
    `\n\n` +
    `# 기초 데이터 (학생이 유학센터에 제공한 정보)\n` +
    factLines +
    `\n\n# 양식 질문 (한국어)\n` +
    input.questionKo +
    (input.questionVi ? `\n\n베트남어 번역 (참고): ${input.questionVi}` : "") +
    (input.maxChars
      ? `\n\n글자수 제한: ${input.maxChars}자 이내`
      : "") +
    `\n\n위 질문에 대한 답변을 작성해주세요. 위의 나이·한국어 실력 기준을 지키세요. 한국어를 잘하는 사람이 쓴 것처럼 매끄럽게 쓰지 말고, 학생이 직접 쓴 것처럼 담백하게. 답변 텍스트만 출력. 다른 설명 없이.`;

  let response;
  try {
    response = await client().messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      output_config: { effort: "medium" },
      system: [
        {
          type: "text",
          text: SYSTEM_PROMPT,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [{ role: "user", content: userText }],
    });
  } catch (e) {
    return {
      ok: false,
      error: `Claude 호출 실패: ${e instanceof Error ? e.message : String(e)}`,
    };
  }

  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    return { ok: false, error: "응답에 텍스트 없음" };
  }

  return {
    ok: true,
    generated_text: textBlock.text.trim(),
    usage: {
      input_tokens: response.usage.input_tokens,
      output_tokens: response.usage.output_tokens,
      cache_read_input_tokens: response.usage.cache_read_input_tokens ?? 0,
      cache_creation_input_tokens:
        response.usage.cache_creation_input_tokens ?? 0,
    },
    model: MODEL,
  };
}
