export function reviewSets(rows, now = Date.now()) {
  const map = new Map();
  for (const row of rows) {
    const key =
      row.area < 2 && row.group != null
        ? JSON.stringify([row.area, row.group])
        : row.id;
    if (!map.has(key))
      map.set(key, { key, all: [], pending: [], priority: 0, last: 0 });
    const g = map.get(key);
    g.all.push(row);
    const attempts = row.runs || [];
    const last = Math.max(row.at || 0, attempts.at(-1)?.at || 0);
    g.solvedAt = Math.max(
      g.solvedAt || 0,
      row.practiceAt || (row.reviewAt === row.at ? 0 : row.at) || 0,
    );
    if (row.reviewAt) g.reviewedAt = Math.max(g.reviewedAt || 0, row.reviewAt);
    // A fresh daily question also writes a run at its original submission.
    const review = attempts.at(-1);
    if (review && !(review.daily && review.at === row.at))
      g.reviewedAt = Math.max(g.reviewedAt || 0, review.at);
    g.last = Math.max(g.last, last);
    if (!row.done || (row.due && row.due <= now)) {
      g.pending.push(row);
      const overdue = row.due && row.due <= now;
      const failures = attempts.filter((r) => !r.pass).length;
      g.priority = Math.max(
        g.priority,
        (overdue ? 100 : 0) +
          Math.min(30, failures * 5) +
          Math.min(
            30,
            Math.max(0, (now - (overdue ? row.due : last)) / 86400000),
          ),
      );
    }
  }
  const byPosition = (a, b) => (a.position ?? 0) - (b.position ?? 0);
  for (const g of map.values()) {
    g.all.sort(byPosition);
    g.pending.sort(byPosition);
  }
  return [...map.values()].sort(
    (a, b) =>
      b.priority - a.priority ||
      b.pending.length - a.pending.length ||
      b.last - a.last,
  );
}

const topics = [
  "도서관 책 반납",
  "수강 신청 마감일",
  "보고서 제출 방식",
  "과학관 셔틀 운행",
  "리허설 도착 시간",
  "포스터용 도표 선택",
  "스터디룸 예약",
  "학생증 재발급",
  "초대장 발송 담당자",
  "박물관 휴관일",
  "학생 식당 결제 방식",
  "워크숍 참가비",
  "엘리베이터 고장",
  "발표 순서",
  "자전거 거치대 설치",
  "현장 학습용 지도",
  "실험 수업 시간 변경",
  "사진 에세이 투고",
  "대여 카메라 문제",
  "북쪽 출입구 공사",
  "야외 공연과 날씨",
  "실험실 시료 관리",
  "졸업 가운 수령",
  "동물의 먹이 저장과 숲의 확산",
  "도시의 나무와 소음",
  "도자기 조각으로 본 고대 교역",
  "나이테로 알아보는 기후",
];
export function listeningTitle(x, extra = []) {
  const kind = x.title.split(" · ")[0];
  const topic =
    typeof x.track === "number"
      ? topics[x.track]
      : extra?.find((t) => t.id === x.track)?.title?.trim();
  return kind + " · " + (topic || x.prompt.slice(0, 65));
}
