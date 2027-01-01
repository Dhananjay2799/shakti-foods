import { buildEcowareMerchantFeed } from "@/lib/ecoware-merchant-feed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/*
 * https://simpliecoware.com/api/merchant-feed/ecoware
 * Fetched daily by Google Merchant Center (scheduled fetch).
 */
export async function GET() {
  try {
    const { xml } = await buildEcowareMerchantFeed();

    return new Response(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
        "X-Robots-Tag": "noindex"
      }
    });
  } catch (error) {
    console.error("Merchant feed failed:", error);

    // A failed fetch keeps Merchant Center's last good copy; an empty
    // feed would remove every product.
    return new Response("Feed temporarily unavailable.", {
      status: 503,
      headers: { "Retry-After": "3600", "Cache-Control": "no-store" }
    });
  }
}
