import { redirectToRecordStore } from "@/lib/admin-store";

export const dynamic = "force-dynamic";

/*
 * Old shared admin URL. The admin is separated by store, so this opens
 * this record inside the store it belongs to.
 */
export default async function LegacyWholesaleInquiryRedirect({ params, searchParams }) {
  const resolvedParams = await Promise.resolve(params || {});
  const recordId = decodeURIComponent(String(resolvedParams.id || ""));

  await redirectToRecordStore({
    table: "wholesale_inquiries",
    column: "id",
    value: recordId,
    // The inquiry's own store (Shakti Foods or Simpli Ecoware).
    path: `/wholesale/${encodeURIComponent(recordId)}`,
    searchParams: await Promise.resolve(searchParams || {})
  });
}
