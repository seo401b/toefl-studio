import { createClient } from "@supabase/supabase-js";
const project = [
  "https://cuoydigfflcwajojcqmm.supabase.co",
  "sb_publishable_aAqJqslFbfiex-UOqcOUyw_UJx3aDkB",
] as const;
export const db = createClient(...project, {
  auth: {
    storageKey: "toefl-studio-session",
    detectSessionInUrl:
      !location.search.includes("code=") &&
      !location.hash.includes("type=recovery"),
    flowType: "implicit",
  },
});

import { recoveryStorage } from "./recovery.mjs";
export const recovery = createClient(...project, {
  auth: {
    storageKey: "toefl-password-reset",
    storage: recoveryStorage(window.localStorage),
    flowType: "pkce",
    detectSessionInUrl: false,
    autoRefreshToken: false,
  },
}).auth;
