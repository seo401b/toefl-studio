export const brand = "Oti",
  redirect =
    typeof location === "undefined" ? "" : location.origin + location.pathname;
export const contact = import.meta.env.VITE_CONTACT,
  operator = import.meta.env.VITE_OPERATOR;
export const enrollment = !!(
  contact &&
  operator &&
  import.meta.env.VITE_POLICY_URL &&
  import.meta.env.VITE_OPEN === "yes"
);
