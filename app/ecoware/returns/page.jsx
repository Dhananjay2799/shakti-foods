import { notFound } from "next/navigation";
import PolicyPage, { policyMetadata } from "@/components/PolicyPage";
import { ECOWARE_SHOW_RETURNS } from "@/lib/policy-nav";

// Hidden for now (lib/policy-nav.js): the page is a 404 until switched on.
export const metadata = ECOWARE_SHOW_RETURNS
  ? policyMetadata("ecoware", "returns")
  : { title: "Page not found", robots: { index: false, follow: false } };

export default function EcowarePolicyPage() {
  if (!ECOWARE_SHOW_RETURNS) {
    notFound();
  }

  // The Ecoware layout already wraps pages in <main>.
  return <PolicyPage storefront="ecoware" pageId="returns" />;
}
