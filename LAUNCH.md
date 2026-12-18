# Oti 회원 공개 설정 가이드

기존 사이트는 https://seo401b.github.io/toefl-studio/ 입니다. 기존 프로젝트를 유지하고 서버 키, OAuth 비밀키와 SMTP 비밀번호는 각 서비스의 설정 화면에만 입력합니다. 채팅, GitHub, VITE_ 변수에 비밀값을 넣지 마세요.

## 1. Netlify에 별도 주소 만들기

[Netlify](https://app.netlify.com/)에서 무료 요금제와 한도를 확인하고 **Add new project → Import an existing project → GitHub**로 들어갑니다. seo401b/toefl-studio 저장소 하나만 허용하고 main을 선택하세요. netlify.toml에서 Node 22, npm run build, dist를 지정해 두었습니다. 처음에는 가입을 닫은 상태로 배포하세요. 아래의 SITE를 실제 발급된 https://사이트명.netlify.app 으로 바꿔 사용합니다. 마지막 슬래시는 경로가 있는 URL에만 붙입니다.

[Supabase Edge Functions Secrets](https://supabase.com/dashboard/project/cuoydigfflcwajojcqmm/functions/secrets)에 COMMUNITY_ORIGIN 값을 SITE로 지정합니다. 주소만 넣고 경로나 마지막 슬래시는 제외합니다. 기존 GitHub Pages 출처는 두 서버 함수에서 계속 허용합니다. 도메인이 바뀌면 다시 설정하세요.

## 2. 인증 주소 등록

[Supabase URL Configuration](https://supabase.com/dashboard/project/cuoydigfflcwajojcqmm/auth/url-configuration)에서 Redirect URLs에 다음 두 주소를 등록합니다.

- https://seo401b.github.io/toefl-studio/
- SITE/

기존에 등록된 다른 서비스 주소는 삭제하지 마세요. Site URL은 프로젝트 전체의 기본값입니다. 다른 서비스에서 쓰고 있다면 그대로 유지하세요. Oti는 돌아올 주소를 개별 요청에 포함합니다. 새 도메인에서는 다시 로그인해야 합니다.

## 3. Google 간편 로그인

1. [Google Auth Platform](https://console.cloud.google.com/auth/overview)에서 프로젝트를 선택하거나 만듭니다. Branding에 Oti, 지원 이메일, 개발자 연락처를 등록합니다. 공개 전에 실제 개인정보처리방침 및 이용약관 URL을 넣고 도메인 소유권을 확인하세요.
2. Audience에서 External을 선택하고 Testing 단계에서 본인 Google 계정을 테스트 사용자로 추가합니다. Data Access는 openid, email, profile 기본 범위만 사용합니다.
3. Clients → Create client → Web application을 선택합니다. Authorized JavaScript origins에 https://seo401b.github.io 와 SITE를 각각 넣습니다. /toefl-studio/ 경로는 여기에 넣지 않습니다.
4. Authorized redirect URIs에는 아래 한 줄을 등록합니다.

```
https://cuoydigfflcwajojcqmm.supabase.co/auth/v1/callback
```

5. [Supabase 인증 공급자](https://supabase.com/dashboard/project/cuoydigfflcwajojcqmm/auth/providers)에서 Google을 열고 Google에서 발급한 Client ID와 Client Secret을 입력하고 활성화합니다. Google 콘솔에서 요구하는 공개 검증을 완료하기 전에는 테스트 사용자만 이용하세요.

[Supabase Google 공식 문서](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) · [인증 주소 안내](https://supabase.com/docs/guides/auth/redirect-urls)

## 4. 이메일 인증 및 비밀번호 찾기

이메일 인증은 활성화되어 있습니다. 외부 회원에게 메일을 보내려면 [사용자 지정 SMTP](https://supabase.com/docs/guides/auth/auth-smtp)를 설정하세요. 기본 발송은 프로젝트 팀원으로 제한됩니다.

1. Resend 등 발송 업체에서 직접 관리하는 도메인을 등록하고 안내되는 DNS 레코드를 추가해 인증합니다. Netlify 기본 주소에는 임의의 DNS 레코드를 추가할 수 없습니다.
2. [Supabase Auth](https://supabase.com/dashboard/project/cuoydigfflcwajojcqmm/auth/templates)에서 SMTP Settings를 열어 Custom SMTP를 켜고 인증한 발신 주소와 이름 Oti, 발송 업체가 제공한 호스트, 포트, 사용자명, 비밀번호를 입력하세요. 링크 추적은 꺼 두세요.
3. Email 공급자와 Confirm email을 켜고 가입 확인과 비밀번호 재설정 템플릿에 기본 {{ .ConfirmationURL }} 링크를 유지합니다. 가입 확인 메일, 재설정 메일, 이메일 변경 확인 메일을 각각 검증합니다. 재설정은 요청했던 브라우저에서 링크를 여세요.
4. 인증 요청 속도 제한, CAPTCHA, 유출 비밀번호 보호의 지원 조건과 비용을 확인하세요. CAPTCHA는 클라이언트 토큰 연동이 준비된 뒤 활성화하세요. 다른 서비스의 인증에도 영향을 줄 수 있습니다.

## 5. 공개 전 확인 사항

- 현재 policy.html은 기존 회원용 안내입니다. 운영자명과 문의처, 개인정보 종류와 목적, 항목별 보유·파기 시점, 이용자 권리와 신고 경로, 인증·메일·호스팅·AI 업체와 위탁 관계, 국외 이전 국가·시기·방법·수신자 연락처·목적·보유 기간·거부 방법과 영향을 실제 계약에 맞춰 확정하세요. 국외 이전 근거와 별도 동의가 필요한지 검토하고 동의가 필요하면 수집 절차를 먼저 마련하세요. [개인정보 보호법 제28조의8](https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1029334953)
- Supabase 도쿄와 OpenAI 사용을 포함해 실제 처리 위치·보존 조건을 확인하세요. [OpenAI 데이터 안내](https://developers.openai.com/api/docs/guides/your-data)
- public/oti 원본 이미지·영상, public/ear 음원, source 자료와 기본 교재에 대해 공개 배포·편집 허용 증빙을 보관하세요. 특히 기존 음성 제공자의 재배포 조건과 제3자 예문을 확인하세요. 자료를 소유하거나 허가받은 범위만 공개합니다. ETS 공식 제휴로 오해할 표현은 쓰지 않습니다.
- 운영자는 마이페이지에서 인증 앱을 등록합니다. 인증 코드는 공유하지 마세요. 일반 사용자에게 운영자 메뉴가 숨겨지는지 확인합니다.

## 6. 개방 순서

Netlify의 별도 테스트 배포에서 아래 환경변수를 지정하고 다시 빌드합니다. 운영자는 실제 공개 가능한 명칭을 사용합니다. VITE_ 변수는 방문자에게 노출됩니다.

| 변수 | 값 |
|---|---|
| VITE_OPERATOR | 공개 운영자명 |
| VITE_CONTACT | 공개 문의 이메일 |
| VITE_POLICY_URL | 확정된 정책 HTTPS URL |
| VITE_GOOGLE | yes |
| VITE_OPEN | yes |

Supabase의 Oti 회원 등록은 아직 닫혀 있습니다. 이 상태에서도 기존 회원의 로그인, 새 테스트 이메일의 인증 메일과 Google 인증 후 복귀까지 확인할 수 있습니다. 가입 권한 오류가 표시되면 회원 등록을 열기 전까지 서비스 접근이 차단된 것입니다. 실제 외부 주소로 발송과 인증 성공을 확인하고 외부 공개에 필요한 검토까지 끝낸 뒤에만 SQL Editor에서 아래 한 줄을 실행합니다. 이 스위치는 전체 Oti 가입을 엽니다.

```sql
update studio_private.flags set registration=true where singleton=true;
```

다시 닫으려면 true를 첫 번째 위치에서 false로 바꾸고 VITE_OPEN을 제거한 상태로 다시 배포하세요. 기존 회원의 학습 기록은 유지됩니다. 이 스위치는 Oti 회원 권한을 제어합니다. 프로젝트 전체의 Supabase Auth 계정 생성 설정은 별개입니다.

## 7. 최종 검증

실제 회원으로 로그인한 뒤 닉네임 변경 → 새로고침 → 재로그인으로 동기화를 확인합니다. 다른 계정은 별도 브라우저에서 확인합니다. 말하기 한 문항을 실제 마이크로 녹음하고 본인 동의하에 채점하세요. 운영자 계정에서 사용량을 비교합니다. 충분한 재고에서 문제 생성 호출이 없는지, 자연스럽게 소진한 유형에서 공용 문제와 음원이 재사용되는지 확인합니다. 운영 DB의 기존 풀이 이력을 조작하지 않습니다. 테스트 계정만 탈퇴해 데이터 삭제까지 확인합니다.
