import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import {
  recoveryStorage,
  parseRecovery,
  passwordIssue,
  verifyRecovery,
} from "./recovery.mjs";
const shared = new Map();
const storage = {
  getItem: (k) => shared.get(k) ?? null,
  setItem: (k, v) => shared.set(k, v),
  removeItem: (k) => shared.delete(k),
};
const calls = [];
const fakeUser = { id: "mock-user", email: "learner@example.test" };
function client() {
  return createClient("https://studio.example.test", "fake", {
    auth: {
      storageKey: "test-reset",
      storage: recoveryStorage(storage),
      autoRefreshToken: false,
      flowType: "pkce",
      detectSessionInUrl: false,
    },
    global: {
      fetch: async (url, opt) => {
        const op = new URL(url).pathname.split("/").at(-1);
        calls.push(op);
        const body = JSON.parse(opt.body || "{}");
        if (op === "recover") {
          assert(body.code_challenge);
          return Response.json({});
        }
        if (op === "token") {
          if (!body.code_verifier || body.auth_code !== "valid")
            return Response.json({ message: "bad code" }, { status: 400 });
          return Response.json({
            access_token: "mock-token",
            refresh_token: "mock-refresh",
            expires_in: 3600,
            token_type: "bearer",
            user: fakeUser,
          });
        }
        if (op === "user") {
          assert.equal(body.password, "mock-password");
          return Response.json(fakeUser);
        }
        throw Error(op);
      },
    },
  }).auth;
}
assert.equal(parseRecovery(new URL("https://example.test/#reset")), null);
assert.equal(
  parseRecovery(new URL("https://example.test/#error=access_denied")).code,
  null,
);
assert(passwordIssue("short", "short"));
assert(passwordIssue("abcdefgh", "12345678"));
assert.equal(passwordIssue("12345678", "12345678"), "");
assert.equal(
  (
    await client().resetPasswordForEmail(fakeUser.email, {
      redirectTo: "https://example.test/",
    })
  ).error,
  null,
);
const next = client();
assert.equal(await verifyRecovery(next, "valid"), true);
assert.equal(
  (await next.updateUser({ password: "mock-password" })).error,
  null,
);
assert.equal(
  [...shared.values()].some((v) => v.includes("mock-token")),
  false,
);
assert.equal(await verifyRecovery(client(), "expired"), false);
console.log("Recovery SDK mock passed", calls);
