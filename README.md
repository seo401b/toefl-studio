# Oti

[매일 조금씩, 오티와 함께](https://seo401b.github.io/toefl-studio/) · A little better, every day.

기존 회원은 이메일로 로그인합니다. 외부 회원 모집은 닫혀 있습니다. 관리자 기능에는 TOTP 인증이 필요합니다.

## 학습

홈에서 진행 중인 시험과 복습할 문제를 확인하세요. 오답노트에서 문제를 고르고 원인을 여러 개 지정할 수 있습니다. 처음 고른 항목이 대표 원인입니다. 오답 분석에서 영역별 반복 원인을 확인하고 강화학습으로 이동하세요. 자유 답변의 복습은 스스로 비교하며 최초 시험 결과를 유지합니다.

## 운영

[Google 로그인, 이메일 인증, Netlify 배포 및 공개 전 확인](LAUNCH.md) · 브라우저 테스트는 node account.test.mjs로 실행합니다.

Node 22.14 이상에서 npm ci, npm test, npm run build를 실행합니다. main 변경 시 Pages가 dist만 배포합니다. 개발용 미리보기는 npm run dev로 실행한 127.0.0.1에서만 지원합니다.

기존 프로젝트에 community.sql을 한 번 적용했습니다. studio_private.original은 이관 검증용 사본입니다. 기존 데이터를 덮어쓰거나 마이그레이션을 다시 실행하지 마세요. 서버 함수는 index.ts와 studio-account.ts를 각각 toefl-coach, studio-account로 배포합니다. 교재가 바뀌면 node catalog-build.mjs로 서버용 식별자 목록을 갱신하세요. 운영 키는 함수 환경에서만 관리합니다.

신규 회원을 받기 전에 인증 메일과 Google OAuth 리디렉션, 탈퇴, 데이터 격리, 약관과 콘텐츠 권리를 확인하세요. 가입은 서버의 studio_private.flags.registration과 빌드 설정 VITE_OPEN, VITE_POLICY_URL, VITE_OPERATOR, VITE_CONTACT가 모두 준비된 후 엽니다. Google 로그인은 기본 활성화되며 VITE_GOOGLE=no로 숨길 수 있습니다. 다른 호스팅으로 변경할 때 두 함수의 COMMUNITY_ORIGIN도 일치시킵니다.

## 캐릭터 가이드

작은 강가를 떠나 미국 대학 마을에 도착한 오티는 연두색 목도리와 책, 여행 가방을 챙깁니다. 도서관에서 읽고 강가에서 방송을 듣습니다. 기숙사 책상에서는 글을 쓰고 학생회관에서 친구와 대화합니다. 실수한 문제는 조개 수집함에 담고 직접 해결하면 진주를 발견합니다.

호기심을 보일 때는 고개를 살짝 기울이고, 해결했을 때는 작게 웃습니다. 실수해도 꾸짖지 않습니다. 실전 시험에는 캐릭터를 표시하지 않습니다. 무음 영상은 한 번 재생하며 저사양 기기와 움직임 줄이기 설정에서는 포스터를 사용합니다.
