import { community, live, endpoint, publishable } from "./release";
import { createClient } from "@supabase/supabase-js";
const project = community
  ? ([
      live ? endpoint : "https://invalid.example",
      live ? publishable : "disabled",
    ] as const)
  : ([
      "https://cuoydigfflcwajojcqmm.supabase.co",
      "sb_publishable_aAqJqslFbfiex-UOqcOUyw_UJx3aDkB",
    ] as const);
export const db = createClient(...project, {
  auth: {
    storageKey: community ? "fourfold-auth" : "toefl-studio-session",
    detectSessionInUrl: live,
    flowType: live ? "pkce" : "implicit",
  },
});

import { recoveryStorage } from "./recovery.mjs";
export const recovery = createClient(...project, {
  auth: {
    storageKey: community ? "fourfold-reset" : "toefl-password-reset",
    storage: recoveryStorage(window.localStorage),
    flowType: "pkce",
    detectSessionInUrl: false,
    autoRefreshToken: false,
  },
}).auth;
