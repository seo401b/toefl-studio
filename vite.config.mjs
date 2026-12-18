export default ({ mode }) =>
  mode === "community"
    ? {
        plugins: [
          {
            name: "community-page",
            transformIndexHtml(html) {
              return html
                .replace("TOEFL Studio", "Fourfold Practice")
                .replace(
                  "</head>",
                  '<meta name="description" content="영어 네 영역 시간 훈련과 듣기 오답 복원 연습"><meta property="og:title" content="Fourfold Practice"><meta property="og:description" content="읽기, 듣기, 쓰기, 말하기를 무료로 연습하세요."></head>',
                );
            },
          },
        ],
      }
    : {};
