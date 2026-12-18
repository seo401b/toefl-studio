# TOEFL Studio

[학습 시작](https://seo401b.github.io/toefl-studio/)

기존 TOEFL 프로젝트의 이메일 계정으로 로그인합니다. 설정에서 기존 Writing Studio JSON을 가져올 수 있습니다. Speaking Lab 텍스트 기록은 완료 회차와 숙련 단계만 복원하고 다시 복습할 수 있게 표시합니다.

Writing에서 문제를 선택한 뒤 구조 분석 → 빈칸 영작 → 한국어 회상 → 논리 설계 → 독립 작성 → 응용으로 진행하세요. 각 단계에서 자가 비교 후 다음 단계로 넘어갑니다. 모범답안과 다른 표현도 가능합니다. 실전 모드는 시간을 제한하며 자동 제출합니다.

Speaking의 전체 재현 및 응용에서 녹음을 지원합니다. 녹음은 화면을 떠나면 사라집니다. 첨삭은 받아쓰기 또는 직접 입력한 텍스트에 적용합니다. AI 사용 시 텍스트가 OpenAI에 전송됩니다.

## 운영

Node 22.14 이상에서 npm ci, npm run dev, npm test, npm run build를 사용합니다. main 브랜치 변경은 GitHub Pages로 자동 배포됩니다. source 폴더에는 원본 앱을 통합용으로 수정한 모듈이 들어 있습니다.

Supabase의 기존 프로젝트에 전용 테이블과 toefl-coach 함수를 추가했습니다. schema.sql은 새 환경을 위한 초기화용으로 기존 환경에 다시 실행하지 마세요. 인증한 소유자의 ID를 관리자만 toefl_notebook.owner에 등록합니다. Edge Function 파일은 index.ts, schema.ts, routes.mjs, voice.mjs, expression.mjs, prompts.json입니다. 함수 내부에서 Supabase Auth로 토큰을 검증하고 소유자 행을 확인합니다. OPENAI_API_KEY는 Edge Function Secrets에만 입력하세요. 모델 배정과 표준 단가는 routes.mjs에서 관리합니다. 새 환경에서는 schema.sql, budget.sql, studio-upgrade.sql 순으로 적용합니다. 하루 한도는 한국 시간 기준 60회입니다.

[ETS Writing 연습 자료](https://www.ets.org/pdfs/toefl/toefl-ibt-lesson-plan-writing.pdf)를 참고한 독립 학습 도구입니다. 공식 성적을 제공하지 않습니다.

## 오답노트

Writing, Speaking 및 보완 문제의 채점 결과에서 원인별 교정 기록을 수집합니다. 반복 필터는 동일한 원인이 서로 다른 제출에서 두 차례 이상 나온 경우를 표시합니다. 이전 기록은 당시의 교정 분류를 사용합니다. 미리 해설을 열면 해당 문제는 숙련 횟수에 반영되지 않습니다. 최근 오답이 포함된 제출 800건, 유형별 보완 시도 15건까지 유지합니다.

심층 분석은 선택 사항입니다. 분석 시 우선순위가 높은 최대 10개 유형의 최근 예시를 OpenAI로 보냅니다. 일일 60회 외에 앱에서 누적 추정액 8.50 USD를 적용합니다. 예약액은 서버가 확인한 사용량으로 정산하며 응답이 유실되면 보수적으로 예약액이 남을 수 있습니다. 다른 서비스 사용액과 이전 지출은 포함되지 않습니다.

## Speaking 실전 시험

Speaking에서 전체 11문항, Listen and Repeat 7문항, Take an Interview 4문항을 선택합니다. 먼저 영어 음성과 마이크를 확인하세요. 상황별 AI 음성을 우선 사용하고 재생할 수 없을 때 기기 음성으로 전환합니다. 마이크 권한을 허용하고 시험 중 화면을 열어 두세요. 템플릿 학습은 별도 탭에서 제공합니다.

문항별 또는 일괄 채점을 선택하면 16kHz 모노 WAV 녹음과 질문을 Supabase를 통해 OpenAI로 전송합니다. 음성 모델은 gpt-audio-1.5, 권한 제한 시 gpt-audio입니다. 녹음 파일은 학습 DB에 저장하지 않습니다. 텍스트 결과가 동기화됩니다. 0~5점은 연습용 문항 점수이고 미채점 문항은 평균에 포함되지 않습니다. 각 문항은 1회 호출이며 예상 최대 비용 0.08달러를 우선 예약하고 사용량으로 정산합니다.

[ETS 시험 안내](https://www.jp.ets.org/pdfs/toefl/toefl-ibt-test-at-a-glance.pdf) · [채점 기준](https://www.ets.org/pdfs/toefl/speaking-rubrics.pdf)

## 영역별 오답과 나의 분석

Speaking 오답에서 문제와 발화를 비교한 뒤 당시 느낌을 선택하고 구간별 듣기와 지연 회상을 연습합니다. 발화 원인 분석은 추정이며 이전 녹음 대신 저장된 발화문과 문제를 사용합니다. 나의 분석에서 영역별 우선순위를 확인하고 필요할 때 심층 분석을 갱신하세요. 이전 보완 문제 중 출처가 없는 기록은 Writing에 남습니다.

## 학습량과 문제 보충

홈과 나의 분석에서 날짜를 선택해 푼 문항과 영역별 시간을 확인합니다. 한국 시간 기준으로 학습 화면의 마지막 활동 후 3분까지 인정하고, 음성 재생과 녹음은 계속 측정합니다. 초 단위로 겹치는 기록은 서버에서 한 번만 반영합니다. 연속 학습일은 한 문제 이상 제출하거나 1분 이상 공부한 날을 셉니다.

로그인 후 앱을 열어 둔 동안과 제출 후, 유형별로 미풀이 실전 두 회분을 목표로 자동 출제합니다. 문항과 음원은 검증한 뒤 개인 계정에 저장합니다. 자동 생성은 하루 0.75 USD 이내에서 진행합니다. 누적 예산이나 호출 한도에 도달하면 기본 문제 및 기록 복습을 이용하세요. 생성 음원은 AI 음성이며 기본 교재의 음원도 합성 음성입니다.

Listening 시험에서는 음원이 한 번만 재생됩니다. 제출 후 오답노트에서 문항을 펼치고 재청취, 의미 회상, 재선택, 표현 복원, 원인 확인, 새 문장 순으로 진행하세요. 복습 기록은 첫 청취 점수와 별도로 유지됩니다. AI 분석에는 첫 답과 복습 답안, 대본, 이전 원인 분류가 전송됩니다.

[ETS 공식 연습시험의 이메일 과제](https://www.ets.org/pdfs/toefl/toefl-ibt-full-length-practice-test-2.pdf#page=31)를 참고해 작성한 자체 문제를 사용합니다. 실전 이메일은 7분입니다.

## 공개 체험판

[체험 시작](https://seo401b.github.io/toefl-studio/practice/) · 로컬에서 npm run dev:community로 실행합니다. npm run build 후 npm run build:demo를 실행하면 기존 개인용 페이지와 공개용 practice 경로가 생성됩니다. 공개 체험 기록은 메모리에만 둡니다. 회원용 인증, AI와 서버 저장은 기본적으로 꺼져 있습니다.

### 별도 회원 환경

- 기존 개인용 프로젝트에 community.sql을 실행하지 마세요. 전용 Supabase 프로젝트에서 schema.sql, budget.sql, studio-upgrade.sql, community.sql을 순서대로 적용합니다. 가입은 이메일 인증과 동의 후에 처리합니다. 개인 기록은 이전하지 않습니다.
- 별도 도메인 호스팅에 VITE_COMMUNITY_URL, VITE_COMMUNITY_KEY(공개 키), VITE_CONTACT, VITE_OPERATOR, VITE_POLICY_URL, VITE_TURNSTILE_KEY를 설정합니다. SMTP, 이메일 인증, 허용 리디렉션 주소와 Turnstile을 Supabase에 구성합니다. Google OAuth는 구성 후 VITE_GOOGLE=yes로 켭니다.
- 서버에 COMMUNITY_ORIGIN을 정확한 사이트 원점으로 설정합니다. studio-account.ts는 studio-account로, 기존 코치 함수 파일은 toefl-coach로 배포합니다. 공개 프로젝트에는 별도 비밀 키를 사용합니다. studio_private.flags의 AI 스위치는 기본 꺼짐이며 비용 상한도 0입니다. 개인용과 합산할 운영 예산을 배정하기 전까지 유지합니다.
- 운영자 지정은 권한 있는 관리자가 studio_private.members의 manager 열에서 진행합니다. 운영 화면은 인증 앱 추가 인증이 필요합니다. 신고 처리와 이용 정지, AI 중지 작업이 감사 기록에 남습니다.
- 별도 프로젝트에서 회원가입과 복구, 삭제, 권한, 메일 전달, 실제 채점, 비용 차단, 백업 복구, 부하 테스트 및 정책 검토 후에만 독립 호스팅에 VITE_OPEN=yes를 설정합니다. GitHub Pages에서는 체험 전용 빌드를 유지합니다.
- 로컬 DB 계약 검증은 npm install --prefix .local-sql @electric-sql/pglite@0.6.3 이후 node community-db.test.mjs로 실행합니다. 실제 Auth 세션과 메일은 검증 범위 밖입니다.
