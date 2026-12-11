import Link from "next/link";
import { RotateCcw, Store, Truck } from "lucide-react";
import { commerce } from "@/lib/commerce";
import { PICKUP_LOCATION } from "@/lib/delivery";
import { ECOWARE_SHOW_RETURNS } from "@/lib/policy-nav";
import { RETURN_DAYS, SHIP_WITHIN_BUSINESS_DAYS } from "@/lib/store-policies";

/*
 * Simpli Ecoware product page: shipping, pickup and returns in three short
 * lines under Add to Cart, so shoppers know the cost and the return terms
 * before they buy. Every number comes from the same place as the cart,
 * checkout and policy pages (lib/commerce.js, lib/delivery.js,
 * lib/store-policies.js), so they always agree.
 */

function money(cents) {
  return cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`;
}

export default function EcowareShippingInfo() {
  const rates = commerce.shipping;
  const city = PICKUP_LOCATION.split(",")[0];

  const rows = [
    {
      Icon: Truck,
      text: (
        <>
          <strong className="font-semibold text-black">
            Ships within {SHIP_WITHIN_BUSINESS_DAYS} business days.
          </strong>{" "}
          {money(rates.smallOrderCents)} under {money(rates.smallOrderBelowCents)},{" "}
          {money(rates.standardCents)} up to {money(rates.freeAboveCents)},{" "}
          <span className="font-semibold text-[#2f6b1f]">free over {money(rates.freeAboveCents)}</span>.
        </>
      ),
      href: "/ecoware/shipping",
      label: "Shipping policy"
    },
    {
      Icon: Store,
      text: (
        <>
          <strong className="font-semibold text-black">Free local pickup</strong> in {city}, chosen at
          checkout.
        </>
      ),
      href: null,
      label: null
    },
    // Returns row only while the return policy is shown (lib/policy-nav.js).
    ECOWARE_SHOW_RETURNS && {
      Icon: RotateCcw,
      text: (
        <>
          <strong className="font-semibold text-black">{RETURN_DAYS}-day returns</strong> on unopened packs.
          We pay return shipping.
        </>
      ),
      href: "/ecoware/returns",
      label: "Returns policy"
    }
  ].filter(Boolean);

  return (
    <ul
      aria-label={ECOWARE_SHOW_RETURNS ? "Shipping, pickup and returns" : "Shipping and pickup"}
      className="mt-4 divide-y divide-black/[0.07] rounded-[18px] border border-black/[0.08] bg-white/70 px-4"
    >
      {rows.map(({ Icon, text, href, label }) => (
        <li key={label || "pickup"} className="flex items-start gap-3 py-3 text-[13px] leading-5 text-black/65">
          <Icon size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-[#1f4d2b]" />
          <span className="min-w-0 flex-1">
            {text}
            {href ? (
              <>
                {" "}
                <Link href={href} className="whitespace-nowrap font-semibold text-black underline-offset-2 hover:underline">
                  Details
                  <span className="sr-only"> ({label})</span>
                </Link>
              </>
            ) : null}
          </span>
        </li>
      ))}
    </ul>
  );
}
