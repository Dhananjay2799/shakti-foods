import { redirectToRecordStore } from "@/lib/admin-store";

export const dynamic = "force-dynamic";

/*
 * Old shared admin URL. The admin is separated by store, so this opens
 * the wholesale page of the store last opened in the admin.
 */
export default async function LegacyWholesaleRedirect({ searchParams }) {
  await redirectToRecordStore({
    path: "/wholesale",
    searchParams: await Promise.resolve(searchParams || {})
  });
}
