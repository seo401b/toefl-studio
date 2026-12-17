import { createClient } from "@supabase/supabase-js";
export const db = createClient(
  "https://cuoydigfflcwajojcqmm.supabase.co",
  "sb_publishable_aAqJqslFbfiex-UOqcOUyw_UJx3aDkB",
  { auth: { storageKey: "toefl-studio-session", detectSessionInUrl: false } },
);
