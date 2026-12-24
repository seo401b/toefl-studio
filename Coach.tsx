import React, { useState } from "react";
import { ask, cacheKey } from "./sync";
import { readingAdvice, evidenceAt } from "./coaching.mjs";
import { listenAdvice, responseContrast } from "./listenAdvice.mjs";
import "./coach.css";
import { oralForm } from "./studioProductive.mjs";

const cache = new Map();
function Personal({ data }) {
  const [thought, type] = useState(""),
    [busy, lock] = useState(false),
    [error, warn] = useState(""),
    [, refresh] = useState(0);
  const key = cacheKey(JSON.stringify([data, thought.trim()]));
  const result = cache.get(key);
  async function submit() {
    if (busy || result) return;
    lock(true);
    warn("");
    const { skill, rule, response, ...context } = data;
    try {
      const { result: r } = await ask(
        "check",
        {
          skill,
          pattern: rule,
          task: {
            format: "풀이 과정 점검",
            material: context,
            criterion: rule,
            instruction:
              "판단 기준을 실제 응답과 대조해 잘한 점이나 처음 어긋난 지점을 찾고, 해당 근거를 어떻게 해석해야 하는지 한국어로 설명하는 연습. 선택 이유는 가설로만 다루며 미응답은 원인을 추측하지 않음.",
            fields: [
              { prompt: "제출한 답", sample: data.target },
              { prompt: "풀이 근거와 선택 이유", sample: rule },
            ],
          },
          responses: [response || "미응답", thought.trim() || "이유 미기재"],
        },
        { note: false },
      );
      if (!r?.feedback || !r?.next)
        throw Error("분석을 받지 못했어요. 다시 시도해 주세요.");
      if (cache.size >= 80) cache.delete(cache.keys().next().value);
      cache.set(key, r);
      refresh((n) => n + 1);
    } catch (e) {
      warn(e.message);
    } finally {
      lock(false);
    }
  }
  return (
    <details className="personalCoach">
      <summary>내 판단 과정 AI 코칭</summary>
      <label>
        이 답을 고른 이유나 헷갈린 점 (선택)
        <textarea
          rows={2}
          maxLength={500}
          disabled={busy}
          value={thought}
          onChange={(e) => {
            type(e.target.value);
            warn("");
          }}
          placeholder="예) 시간은 맞았는데 누구에게 적용되는지 헷갈렸어요."
        />
      </label>
      {result ? (
        <div aria-live="polite">
          <strong>내 풀이에 대한 AI 의견</strong>
          <p>{result.feedback}</p>
          {result.revision && <p lang="en">{result.revision}</p>}
          <strong>다음 문제에서 해 볼 일</strong>
          <p>{result.next}</p>
        </div>
      ) : (
        <>
          <small>
            요청하면 이 문항과 답안, 표시한 근거·복습 정보, 입력한 이유가 AI에
            전송되고 이용 한도가 적용돼요. 원인 분석은 추정이에요.
          </small>
          <button disabled={busy || !window.studio?.ready} onClick={submit}>
            {busy
              ? "분석 중…"
              : window.studio?.ready
                ? "내 답 분석하기"
                : "AI 연결이 필요해요"}
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
export function Coach({ data, observation, children }) {
  return (
    <div className="answerCoach">
      <strong>내 풀이 점검</strong>
      <p>{observation}</p>
      {children}
      <strong>다음 문제를 풀 때</strong>
      <p>{data.rule}</p>
      {!(data.skill === "speaking" && !data.response) && (
        <Personal key={JSON.stringify(data)} data={data} />
      )}
    </div>
  );
}
export function ReadingCoach({ p, q, value, evidence = null, flag = false }) {
  const { rule, trap } = readingAdvice(q, value);
  const selected = evidenceAt(p.text, evidence, q.quote);
  const right = value === q.key,
    response = q.options[value];
  const observation = !response
    ? "답이 비어 있어요. 먼저 질문 속 대상과 조건만 찾아 답을 짧게 예상한 다음 보기를 펴세요."
    : right
      ? flag
        ? "헷갈렸지만 정답을 골랐어요. 가장 고민한 오답의 조건 한 개를 본문과 대조해 왜 제외되는지 말해 보세요."
        : "맞힌 기준을 다시 쓸 수 있게 보기를 가리고 근거를 자기 말로 한 문장만 바꿔 보세요."
      : trap ||
        "‘" +
          response +
          "’에서 본문이 실제로 보장하는 범위까지 밑줄을 그어 보세요. 나머지 부분이 정답과 갈리는 지점인지 확인하세요.";
  return (
    <Coach
      data={{
        skill: "reading",
        rule,
        passage: p.text,
        question: q.prompt,
        options: q.options,
        response,
        target: q.options[q.key],
        evidence: q.quote,
        selected: selected?.line,
        flag,
        explanation: q.why,
        trap,
      }}
      observation={observation}
    >
      {selected ? (
        <>
          <p>
            <b>내가 표시한 문장</b>　{selected.line}
          </p>
          <p>
            {selected.overlap
              ? right
                ? "표시한 문장에 정답 단서가 있어요. 이 문장의 어느 표현을 정답에서 바꿔 썼는지 찾아보세요."
                : "표시한 문장 안에 정답 단서가 있습니다. 다시 찾기보다 이 문장의 주어·조건·결론 중 무엇이 내 선택지에서 달라졌는지 먼저 보세요."
              : right
                ? "다른 문장을 근거로 맞혔어요. 두 문장을 연결하는 표현을 찾아 내 근거만으로도 충분한지 확인하세요."
                : "표시한 문장과 해설의 근거가 달라요. 내 문장이 배경만 알려 주는지, 질문의 조건까지 확정하는지 비교하세요."}
          </p>
        </>
      ) : (
        <p>
          표시한 근거가 없어 선택 과정은 알 수 없어요. 다음에는 답을 확정하는
          표현이 있는 문장을 먼저 눌러 보세요.
        </p>
      )}
      <p>
        <b>비교할 근거</b>　{q.quote}
      </p>
    </Coach>
  );
}
export function ListeningCoach({
  b,
  value,
  script,
  replay = null,
  line = "",
  flag = false,
  notes = null,
}) {
  const response = b[2][value],
    target = b[2][b[3]],
    right = value === b[3];
  const observation = !response
    ? "첫 답이 없어요. 다음에는 들은 내용을 짧게 바꿔 말하고 가장 가까운 보기를 찾으세요."
    : replay == null
      ? right
        ? "핵심 뜻을 맞혔어요. 같은 의미를 가진 대본과 선택지의 표현을 한 쌍으로 찾아보세요."
        : "내 답 ‘" +
          response +
          "’을 뒷받침하려면 어떤 말이 들려야 했을까요? 아래 단서와 비교해 보세요."
      : right
        ? replay === b[3]
          ? "두 번 모두 맞혔어요. 들린 단어를 그대로 반복하지 않고도 같은 뜻을 고른 기준을 말해 보세요."
          : "처음에는 맞았지만 다시 듣고 바뀌었어요. 답을 바꾸기 전에 첫 답을 뒤집는 말이 실제로 있었는지 확인하세요."
        : replay === b[3]
          ? "다시 듣고 바로잡았어요. 두 번째에 새로 잡은 표현을 표시하고 첫 청취 때 그 앞뒤를 묶어 듣는 연습을 하세요."
          : replay === value
            ? "두 번 모두 같은 보기를 골랐어요. 대본을 읽어도 같은 답인지 확인하세요. 읽으면 풀릴 때는 소리 구분을, 읽어도 헷갈리면 선택지 의미를 먼저 연습하세요."
            : "두 번의 선택이 달랐어요. 두 보기에 공통으로 빠진 조건이 있는지 먼저 대본으로 확인하세요.";
  return (
    <Coach
      data={{
        skill: "listening",
        rule: listenAdvice(b),
        script,
        question: b[1],
        options: b[2],
        response,
        target,
        replay: b[2][replay],
        flag,
        line,
        notes,
        explanation: b[4],
      }}
      observation={observation}
    >
      {responseContrast(b, value) && <p>{responseContrast(b, value)}</p>}
      {line && (
        <p>
          <b>다시 들을 대목</b>　{line}
        </p>
      )}
    </Coach>
  );
}
export function BuildCoach({ s }) {
  const chosen = s.chosen || [],
    response = chosen.join(" "),
    target = s.answer;
  const extra = chosen.find(
    (c) => !(" " + target + " ").includes(" " + c + " "),
  );
  let prefix = "";
  const misplaced = chosen.find((c) => {
    prefix = (prefix + " " + c).trim();
    return !(target + " ").startsWith(prefix + " ");
  });
  const observation = !response
    ? "첫 조각이 막히면 이미 주어진 부분이 주어인지, 동사까지 포함하는지부터 확인하세요."
    : response === target
      ? "조립이 맞았어요. 빠진 조각까지 설명할 수 있도록 다른 후보를 넣었을 때 깨지는 문법 관계를 하나 찾아보세요."
      : extra
        ? "‘" +
          extra +
          "’는 완성문에 들어가지 않는 조각이에요. 이 조각을 넣으면 앞뒤에 어떤 형태가 필요해지는지 정답과 비교하세요."
        : misplaced
          ? "정답 순서와 처음 갈리는 조각은 ‘" +
            misplaced +
            "’입니다. 그 바로 앞에서 문장을 멈추고 다음에 필요한 성분을 말해 보세요."
          : "지금까지의 순서는 맞지만 문장이 끝나지 않았어요. 동사와 전치사 뒤에 필요한 성분을 확인하세요.";
  return (
    <Coach
      observation={observation}
      data={{
        skill: "writing",
        question: s.prompt,
        lead: s.lead,
        options: s.options,
        response,
        target,
        rule:
          "먼저 ‘" +
          s.lead +
          "’ 뒤에 들어갈 문장 뼈대를 만들고 수식어는 나중에 붙이세요. 마지막에 ‘" +
          target +
          "’을 덩어리로 가리고 같은 구조로 한 번 더 조립하세요.",
        explanation: s.why,
      }}
    />
  );
}
export function WritingCoach({ q, text }) {
  const email = q.type === "email";
  const rule = email
    ? "받는 사람 입장에서 읽고, 세 요구사항마다 그에 답한 문장 하나씩을 표시하세요. 마지막 요청에는 상대가 바로 실행할 수 있는 행동과 필요한 정보를 넣으세요."
    : "내 주장 → 왜 그런지 → 구체적인 상황 → 그 결과가 주장을 어떻게 지지하는지 순서로 연결하세요. 다른 학생의 의견을 뺀 뒤에도 내 기여가 한 문장 이상 남아야 합니다.";
  const angle =
    q.id === "studio-market-email"
      ? "전기가 없어서 시연의 어느 부분이 불가능한지, 대안에서 관람객이 직접 할 일은 무엇인지, 이미 배포된 안내를 어떻게 정정할지 확인하세요."
      : q.id === "studio-archive-discussion"
        ? "‘인기가 많다’나 ‘사라질 수 있다’는 두 학생이 이미 꺼낸 논점입니다. 사람들이 존재를 모르는 자료는 신청조차 못 한다는 식으로 판단 기준의 한계를 짚어 보세요."
        : email
          ? "요청만 읽고도 상대방이 어떤 답을 보내야 할지 알 수 있는지 확인하세요."
          : "예시를 지웠을 때와 넣었을 때 주장이 얼마나 더 설득력 있어지는지 확인하세요.";
  return (
    <Coach
      data={{
        skill: "writing",
        rule,
        question: q.prompt,
        points: q.points,
        response: text,
        target: q.sample,
      }}
      observation={angle}
    >
      {email && (
        <ol>
          {q.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ol>
      )}
    </Coach>
  );
}
export function OralCoach({ x }) {
  const response = x.grade?.transcript || "";
  const repeat = x.type === "repeat";
  const promptTip = [
    "최근 소식 하나를 정하고 ‘무슨 소식인지 → 어디서 들었는지 → 듣고 무엇을 했는지’로 답하세요. 뉴스 앱을 여러 개 나열하면 정작 물어본 경험이 빠지기 쉽습니다.",
    "두 출처의 정보가 다르다는 상황을 먼저 만드세요. 행사 시각이 다르다면 주최 측 공지의 수정 날짜를 확인하고 그래도 다를 때 누구에게 연락할지까지 말해 보세요.",
    "짧은 일일 뉴스와 긴 주간 보도 중 하나를 먼저 고르세요. 내 일과의 구체적인 시간대에 두 방식을 각각 대입해 선택한 쪽이 더 잘 맞는 이유를 보여 주세요.",
    "정확성이나 동네별 소식의 다양성처럼 기준 하나를 정하세요. 그 기준으로 기자를 고용할 때와 주민 게시판을 만들 때를 같은 사건에 대입하면 비교의 근거가 생깁니다.",
  ][oralForm.interview.indexOf(x.question)];
  const rule =
    promptTip ||
    (repeat
      ? "문장을 의미 단위로 끊은 뒤, 각 덩어리의 첫 단어를 기억하세요. 마지막 구절부터 앞 구절을 하나씩 붙이고 끝으로 전체를 한 번에 말하세요."
      : "첫 문장에서 질문에 바로 답하세요. 이어서 구체적인 상황 한 가지와 그 결과를 설명하고, 마지막에 그 결과가 내 판단을 어떻게 뒷받침하는지 연결하세요.");
  const tokens = (t) => t.toLowerCase().match(/[a-z0-9’']+/g) || [];
  const expected = tokens(x.question),
    actual = tokens(response);
  const i = expected.findIndex((w, i) => w !== actual[i]);
  const observation = repeat
    ? i >= 0 && response
      ? "받아쓰기와 원문이 처음 갈리는 구간은 ‘" +
        expected.slice(Math.max(0, i - 1), i + 3).join(" ") +
        "’입니다. 인식 오류일 수도 있으니 녹음에서 이 부분만 먼저 확인하세요."
      : "원문을 보지 않고 따라 한 뒤 짧은 기능어와 어미까지 같은지 녹음으로 점검하세요."
    : "질문을 다시 읽고 첫 문장만 들어 보세요. 무엇을 묻는지 모르는 사람도 내 답에서 주제와 입장을 알아낼 수 있을까요?";
  return (
    <Coach
      observation={observation}
      data={{
        skill: "speaking",
        rule,
        question: x.question,
        response,
        target: repeat ? x.question : x.grade?.example,
        source: "자동 전사, 음성 인식 오류 가능",
      }}
    />
  );
}
