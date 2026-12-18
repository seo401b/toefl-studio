export const community = import.meta.env.MODE === "community";
const env = import.meta.env;
export const brand = community ? "Fourfold Practice" : "TOEFL Studio";
export const endpoint = env.VITE_COMMUNITY_URL;
export const publishable = env.VITE_COMMUNITY_KEY;
export const contact = env.VITE_CONTACT;
export const operator = env.VITE_OPERATOR;
export const live =
  community && typeof location!=='undefined' && !location.hostname.endsWith('.github.io') &&
  !!(
    endpoint &&
    publishable &&
    operator &&
    contact &&
    env.VITE_POLICY_URL &&
    env.VITE_TURNSTILE_KEY &&
    env.VITE_OPEN === "yes"
  );
export const redirect =
  typeof location === "undefined" ? "" : location.origin + location.pathname;
