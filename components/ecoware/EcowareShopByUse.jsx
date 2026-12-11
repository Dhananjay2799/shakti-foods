import Link from "next/link";
import { ArrowRight, Building2, Home, PartyPopper, UtensilsCrossed } from "lucide-react";
import { displayTitle, piecesPerPack } from "@/lib/ecoware-product-text";

/*
 * Simpli Ecoware home page: "Shop by how you serve". One card per kind of
 * customer, each with the products that suit it (by product id) and a next
 * step. A product that's missing or deleted is skipped, and a card with no
 * products left is hidden. `products` are the storefront products from
 * getStorefrontProducts().
 */

const USES = [
  {
    id: "restaurants",
    title: "Restaurants & takeout",
    text: "Clamshell boxes and bowls for takeout and delivery, compartment plates for dine-in.",
    Icon: UtensilsCrossed,
    productIds: ["box", "bowl", "plate-3cp"],
    cta: { label: "Get bulk pricing", href: "/wholesale/quote" }
  },
  {
    id: "catering",
    title: "Catering & buffets",
    text: "Compartment trays and plates that keep every dish separate, from the kitchen to the guest.",
    Icon: Building2,
    productIds: ["tray-5cp", "plate-9", "plate-12"],
    cta: { label: "Get bulk pricing", href: "/wholesale/quote" }
  },
  {
    id: "events",
    title: "Weddings & events",
    text: "Thali plates, large dinner plates and bowls for big guest lists.",
    Icon: PartyPopper,
    productIds: ["plate-9", "plate-12", "bowl"],
    cta: { label: "Try free samples", href: "/sample-requests" }
  },
  {
    id: "home",
    title: "Home & everyday",
    text: "Plates, bowls and lunch boxes for family meals and parties, with no dishes to wash.",
    Icon: Home,
    productIds: ["plate-3cp", "bowl", "box"],
    cta: { label: "Shop all products", href: "/products" }
  }
];

function eachPrice(product) {
  const price = Number(product.unitPrice ?? product.price ?? 0);
  const count = piecesPerPack(product);

  if (!(price > 0) || !count) {
    return null;
  }

  return `${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(price / count)} each`;
}

export default function EcowareShopByUse({ products = [] }) {
  const byId = new Map(products.map((product) => [product.id || product.product_id, product]));

  const uses = USES.map((use) => ({
    ...use,
    items: use.productIds.map((id) => byId.get(id)).filter(Boolean)
  })).filter((use) => use.items.length > 0);

  if (uses.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="shop-by-use-heading" className="bg-[#f8f6ef]">
      <div className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 sm:py-20">
        <p className="text-[11px] font-black uppercase tracking-[0.25em] text-[#4d7c2f]">
          Shop by use
        </p>

        <h2
          id="shop-by-use-heading"
          className="mt-4 max-w-2xl text-3xl font-black leading-tight tracking-tight sm:text-4xl md:text-5xl"
        >
          What are you serving?
        </h2>

        <p className="mt-4 max-w-2xl text-[15px] leading-7 text-black/60 sm:text-[17px] sm:leading-8">
          Pick your kind of service to see the plates, bowls, trays and boxes that suit it.
        </p>

        <ul className="mt-10 grid gap-5 md:grid-cols-2">
          {uses.map(({ id, title, text, Icon, items, cta }) => (
            <li
              key={id}
              className="flex flex-col rounded-[26px] border border-black/[0.07] bg-white p-6 shadow-[0_10px_30px_rgba(38,24,18,0.05)] sm:p-7"
            >
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#eef3e2] text-[#2f6b1f]">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-[21px] font-black tracking-[-0.03em]">{title}</h3>
                  <p className="mt-1 text-sm leading-6 text-black/60">{text}</p>
                </div>
              </div>

              <ul className="mt-5 grid gap-2.5">
                {items.map((product) => (
                  <li key={product.id}>
                    <Link
                      href={`/products/${product.slug}`}
                      className="group flex items-center gap-3 rounded-2xl bg-[#faf8f2] p-2 pr-4 transition hover:bg-[#f1ede2]"
                    >
                      {product.image ? (
                        <img
                          src={product.image}
                          alt=""
                          width={48}
                          height={60}
                          loading="lazy"
                          className="h-[60px] w-12 shrink-0 rounded-xl object-cover"
                        />
                      ) : null}
                      <span className="min-w-0 flex-1 text-[15px] font-bold leading-tight">
                        {displayTitle(product.title)}
                      </span>
                      {eachPrice(product) ? (
                        <span className="shrink-0 text-[13px] font-semibold text-black/55">{eachPrice(product)}</span>
                      ) : null}
                      <ArrowRight
                        size={16}
                        aria-hidden="true"
                        className="shrink-0 text-black/40 transition-transform group-hover:translate-x-0.5"
                      />
                    </Link>
                  </li>
                ))}
              </ul>

              <Link
                href={cta.href}
                className="mt-5 inline-flex w-fit items-center gap-1.5 text-sm font-black text-[#2f6b1f] transition hover:text-black"
              >
                {cta.label}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
