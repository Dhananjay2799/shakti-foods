/*
 * Simpli Ecoware's Returns & Refunds policy is hidden for now (owner's
 * request, Dec 2026): no link, no page (/returns is a 404), and no return
 * terms in the other Ecoware policies, the product page or checkout.
 * Set this to true to bring it all back. Shakti Foods is not affected.
 */
export const ECOWARE_SHOW_RETURNS = false;

/** Customer help pages, in the order they appear in footers and on each page. */
export const POLICY_NAV = [
  { id: "shipping", label: "Shipping" },
  { id: "returns", label: "Returns & Refunds" },
  { id: "faq", label: "FAQ" },
  { id: "privacy", label: "Privacy Policy" },
  { id: "terms", label: "Terms of Service" }
];

/** The help pages one store shows (Ecoware without Returns while hidden). */
export function policyNavFor(storefront) {
  return storefront === "ecoware" && !ECOWARE_SHOW_RETURNS
    ? POLICY_NAV.filter((item) => item.id !== "returns")
    : POLICY_NAV;
}
