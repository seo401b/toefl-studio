# TOEFL Studio

[학습 시작](https://seo401b.github.io/toefl-studio/)

기존 TOEFL 프로젝트의 이메일 계정으로 로그인합니다. 설정에서 기존 Writing Studio JSON을 가져올 수 있습니다. Speaking Lab 텍스트 기록은 완료 회차와 숙련 단계만 복원하고 다시 복습할 수 있게 표시합니다.

Writing에서 문제를 선택한 뒤 구조 분석 → 빈칸 영작 → 한국어 회상 → 논리 설계 → 독립 작성 → 응용으로 진행하세요. 각 단계에서 자가 비교 후 다음 단계로 넘어갑니다. 모범답안과 다른 표현도 가능합니다. 실전 모드는 시간을 제한하며 자동 제출합니다.

Speaking의 전체 재현 및 응용에서 녹음을 지원합니다. 녹음은 화면을 떠나면 사라집니다. 첨삭은 받아쓰기 또는 직접 입력한 텍스트에 적용합니다. AI 사용 시 텍스트가 OpenAI에 전송됩니다.

## 운영

Node 22.14 이상에서 npm ci, npm run dev, npm test, npm run build를 사용합니다. main 브랜치 변경은 GitHub Pages로 자동 배포됩니다. source 폴더에는 원본 앱을 통합용으로 수정한 모듈이 들어 있습니다.

Supabase의 기존 프로젝트에 전용 테이블과 toefl-coach 함수를 추가했습니다. schema.sql은 새 환경을 위한 초기화용으로 기존 환경에 다시 실행하지 마세요. 인증한 소유자의 ID를 관리자만 toefl_notebook.owner에 등록합니다. Edge Function 파일은 index.ts, schema.ts, routes.mjs, prompts.json입니다. 함수 내부에서 Supabase Auth로 토큰을 검증하고 소유자 행을 확인합니다. OPENAI_API_KEY는 Edge Function Secrets에만 입력하세요. 모델 배정과 표준 단가는 routes.mjs에서 관리합니다. 새 환경에서는 schema.sql 이후 budget.sql을 적용합니다. 하루 한도는 한국 시간 기준 60회입니다.

[ETS Writing 연습 자료](https://www.ets.org/pdfs/toefl/toefl-ibt-lesson-plan-writing.pdf)를 참고한 독립 학습 도구입니다. 공식 성적을 제공하지 않습니다.

## 오답노트

Writing, Speaking 및 보완 문제의 채점 결과에서 원인별 교정 기록을 수집합니다. 반복 필터는 동일한 원인이 서로 다른 제출에서 두 차례 이상 나온 경우를 표시합니다. 이전 기록은 당시의 교정 분류를 사용합니다. 미리 해설을 열면 해당 문제는 숙련 횟수에 반영되지 않습니다. 최근 오답이 포함된 제출 800건, 유형별 보완 시도 15건까지 유지합니다.

심층 분석은 선택 사항입니다. 분석 시 우선순위가 높은 최대 10개 유형의 최근 예시를 OpenAI로 보냅니다. 일일 60회 외에 앱에서 누적 추정액 8.50 USD를 적용합니다. 예약액은 서버가 확인한 사용량으로 정산하며 응답이 유실되면 보수적으로 예약액이 남을 수 있습니다. 다른 서비스 사용액과 이전 지출은 포함되지 않습니다.
