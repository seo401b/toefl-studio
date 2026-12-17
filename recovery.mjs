// Only the PKCE verifier must survive opening the email in a new tab.
export function recoveryStorage(shared) {
  const memory = new Map();
  return {
    getItem(k) {
      return k.endsWith("-code-verifier")
        ? shared.getItem(k)
        : (memory.get(k) ?? null);
    },
    setItem(k, v) {
      if (k.endsWith("-code-verifier")) shared.setItem(k, v);
      else memory.set(k, v);
    },
    removeItem(k) {
      if (k.endsWith("-code-verifier")) shared.removeItem(k);
      else memory.delete(k);
    },
  };
}
export function parseRecovery(url) {
  const hash = new URLSearchParams(url.hash.slice(1));
  if (
    [hash, url.searchParams].some((p) => p.has("error") || p.has("error_code"))
  )
    return { code: null };
  return url.searchParams.has("code")
    ? { code: url.searchParams.get("code") }
    : null;
}
export async function verifyRecovery(client, code) {
  if (!code) return false;
  let recovered = false;
  const {
    data: { subscription },
  } = client.onAuthStateChange((event) => {
    if (event === "PASSWORD_RECOVERY") recovered = true;
  });
  try {
    const { data, error } = await client.exchangeCodeForSession(code);
    return !!(!error && data.session && recovered);
  } finally {
    subscription.unsubscribe();
  }
}
export function passwordIssue(password, repeat) {
  if (password.length < 8) return "비밀번호는 8자 이상 입력하세요.";
  if (password !== repeat) return "두 비밀번호가 일치하지 않습니다.";
  return "";
}
