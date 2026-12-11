import Image from "next/image";
import Link from "next/link";

import EcowareCartButton from "@/components/ecoware/EcowareCartButton";
import EcowareMobileMenu from "@/components/ecoware/EcowareMobileMenu";
import { CartProvider } from "@/components/CartProvider";
import { policyNavFor } from "@/lib/policy-nav";
import { commerce } from "@/lib/commerce";
import { PICKUP_LOCATION } from "@/lib/delivery";
import { getEcowareContact } from "@/lib/ecoware-contact";
import { ECOWARE_STOREFRONT, getStorefrontSiteUrl } from "@/lib/storefront-config";
import EcowareHelpBand from "@/components/ecoware/EcowareHelpBand";
import { Mail, MessageCircle, Phone } from "lucide-react";

export const metadata = {
  // Links, canonical tags and share previews use the Simpli Ecoware domain
  // (NEXT_PUBLIC_ECOWARE_URL), not Shakti Foods' from the root layout.
  metadataBase: new URL(getStorefrontSiteUrl(ECOWARE_STOREFRONT)),

  title: {
    default: "Simpli Ecoware",
    template: "%s | Simpli Ecoware"
  },

  description:
    "Sustainable tableware and food-service packaging made from sugarcane bagasse.",

  // Its own preview for shared links (otherwise Shakti Foods' rice image
  // from the root layout would show).
  openGraph: {
    title: "Simpli Ecoware | Compostable Plates, Bowls & Containers",
    description:
      "Sustainable tableware and food-service packaging made from sugarcane bagasse.",
    type: "website",
    siteName: "Simpli Ecoware",
    images: [
      {
        url: "/images/share/ecoware-og.jpg",
        width: 1200,
        height: 630,
        alt: "Simpli Ecoware compostable plates, bowls and containers made from sugarcane"
      }
    ]
  },

  twitter: {
    card: "summary_large_image",
    title: "Simpli Ecoware | Compostable Plates, Bowls & Containers",
    description:
      "Sustainable tableware and food-service packaging made from sugarcane bagasse.",
    images: ["/images/share/ecoware-og.jpg"]
  },

  // Square icons for Google (see app/layout.js). /favicon.ico on the
  // Ecoware website serves the Ecoware one (next.config.mjs).
  icons: {
    icon: [
      { url: "/icons/ecoware-favicon.ico", sizes: "16x16 32x32 48x48" },
      { url: "/icons/ecoware-48.png", sizes: "48x48", type: "image/png" },
      { url: "/icons/ecoware-96.png", sizes: "96x96", type: "image/png" },
      { url: "/icons/ecoware-192.png", sizes: "192x192", type: "image/png" }
    ],
    shortcut: "/icons/ecoware-favicon.ico",
    apple: { url: "/icons/ecoware-apple-180.png", sizes: "180x180" }
  }
};

/* =========================================================
   SIMPLI ECOWARE BRAND
========================================================= */

function EcowareBrand({ footer = false }) {
  return (
    <Link
      href="/"
      className="flex min-w-0 items-center gap-2.5 sm:gap-3"
    >
      {/* Logo */}
      <div
        className={`relative shrink-0 ${
          footer
            ? "h-[74px] w-[74px] sm:h-[82px] sm:w-[82px]"
            : "h-9 w-9 sm:h-10 sm:w-10 lg:h-[42px] lg:w-[42px]"
        }`}
      >
        <Image
          src="/images/logo-ecoware-icon.png"
          alt="Simpli Ecoware"
          fill
          priority={!footer}
          sizes={footer ? "82px" : "56px"}
          className="object-contain"
        />
      </div>

      {/* Brand text */}
      <div className="min-w-0">
        <div
          className={`whitespace-nowrap font-black leading-none tracking-[-0.045em] text-black ${
            footer
              ? "text-[20px] sm:text-[24px]"
              : "text-[15px] min-[390px]:text-[16px] sm:text-[18px]"
          }`}
        >
          <span>SIMPLI </span>
          <span>EC</span>

          {/* Green O */}
          <span className="relative mx-[1px] inline-flex aspect-square h-[0.92em] translate-y-[0.04em] items-center justify-center rounded-full bg-[#4d9c2d] text-white">
            <span className="absolute h-[55%] w-[32%] -rotate-[28deg] rounded-[100%_0_100%_0] bg-white" />
          </span>

          <span>WARE</span>
        </div>

        <div
          className={`mt-1 whitespace-nowrap font-semibold italic leading-none text-[#27802f] ${
            footer
              ? "text-[12px] sm:text-[14px]"
              : "text-[9px] sm:text-[10px]"
          }`}
        >
          Good for Earth, Good for You
        </div>

        {footer && (
          <div className="mt-2 whitespace-nowrap text-[9px] font-semibold uppercase tracking-[0.25em] text-black/75 sm:text-[10px]">
            Made from Sugarcane Bagasse
          </div>
        )}
      </div>
    </Link>
  );
}

/* =========================================================
   LAYOUT
========================================================= */

export default function EcowareLayout({ children }) {
  const year = new Date().getFullYear();

  // Free-shipping bar: same threshold as the cart and checkout.
  const freeShippingAbove = `$${Math.round(commerce.shipping.freeAboveCents / 100)}`;
  const pickupCity = PICKUP_LOCATION.split(",")[0];

  // Phone, WhatsApp and email (same as the Ecoware policy pages).
  const contact = getEcowareContact();

  return (
    <CartProvider>
      <div className="min-h-screen bg-[#f8f6ef] text-black">
        {/* =================================================
            FREE-SHIPPING BAR
            In the page flow above the header; the header and the page
            below sit in one box, so every page's spacing under the
            header stays the same.
        ================================================= */}

        <Link
          href="/shipping"
          className="flex h-8 items-center justify-center gap-2 bg-[#1f4d2b] px-4 text-center text-[12px] font-semibold text-white transition hover:bg-[#173a20] sm:text-[13px]"
        >
          <span>Free shipping on orders over {freeShippingAbove}</span>
          <span aria-hidden="true" className="hidden text-white/50 sm:inline">
            ·
          </span>
          <span className="hidden text-white/85 sm:inline">
            Free local pickup in {pickupCity}
          </span>
        </Link>

        <div className="relative">
        {/* =================================================
            HEADER

            IMPORTANT:
            Header remains absolute because /ecoware uses it
            over the sugarcane hero image.

            Individual pages provide their own header clearance.
        ================================================= */}

        <header className="absolute left-0 right-0 top-0 z-50">
          {/* Same size, corners, border and shadow as the Shakti Foods bar
              (components/Navbar.jsx). */}
          <div className="px-3 pt-2.5 sm:px-4 sm:pt-3 lg:px-8 lg:pt-4">
            <div className="mx-auto flex h-[64px] w-full max-w-[920px] items-center justify-between rounded-[24px] border border-white/80 bg-white/[0.96] px-4 shadow-[0_10px_30px_rgba(38,24,18,0.14)] backdrop-blur-xl sm:h-[66px] sm:px-5 lg:h-[54px] lg:rounded-[22px] lg:px-4">
              {/* Brand */}
              <EcowareBrand />

              {/* Desktop Navigation */}
              <nav className="hidden items-center gap-0.5 lg:flex">
                <Link
                  href="/"
                  className="rounded-full px-3 py-2 text-[13px] font-bold transition hover:bg-black/5"
                >
                  Home
                </Link>

                <Link
                  href="/products"
                  className="rounded-full px-3 py-2 text-[13px] font-bold transition hover:bg-black/5"
                >
                  Products
                </Link>

                <Link
                  href="/sustainability"
                  className="rounded-full px-3 py-2 text-[13px] font-bold transition hover:bg-black/5"
                >
                  Sustainability
                </Link>

                <Link
                  href="/#wholesale"
                  className="rounded-full px-3 py-2 text-[13px] font-bold transition hover:bg-black/5"
                >
                  Wholesale
                </Link>

                <Link
                  href="/about"
                  className="rounded-full px-3 py-2 text-[13px] font-bold transition hover:bg-black/5"
                >
                  About
                </Link>

                <Link
                  href="/contact"
                  className="rounded-full px-3 py-2 text-[13px] font-bold transition hover:bg-black/5"
                >
                  Contact
                </Link>

                <a
                  href="https://shaktifoodsus.com"
                  className="
                    ml-1
                    flex
                    items-center
                    gap-1.5
                    rounded-full
                    border
                    border-black
                    px-3
                    py-1
                    text-[13px]
                    font-bold
                    transition
                    hover:bg-black
                    hover:text-white
                  "
                >
                  <span className="relative h-6 w-6 shrink-0 overflow-hidden rounded-full bg-white">
                    <Image
                      src="/images/logo-shakti.png"
                      alt=""
                      fill
                      sizes="28px"
                      className="object-contain p-[2px]"
                    />
                  </span>

                  <span>Shakti Foods</span>
                </a>
              </nav>

              {/* Actions */}
              <div className="flex shrink-0 items-center gap-2">
                <EcowareCartButton />

                <div className="lg:hidden">
                  <EcowareMobileMenu />
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* =================================================
            PAGE
        ================================================= */}

        <main>{children}</main>
        </div>

        {/* "Need help?" band: WhatsApp, call, email (not on /contact) */}
        <EcowareHelpBand contact={contact} />

        {/* =================================================
            FOOTER
        ================================================= */}

        <footer className="border-t border-black/10 bg-[#f8f6ef]">
          <div className="mx-auto max-w-[1536px] px-6 py-14 sm:px-8 lg:px-12 lg:py-16">
            <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-[1.3fr_.6fr_.7fr_.9fr] lg:gap-12">
              {/* BRAND */}
              <div>
                <EcowareBrand footer />

                <p className="mt-7 max-w-[540px] text-[16px] leading-8 text-black/60 sm:text-[17px]">
                  Sustainable plates, bowls, trays and food-service packaging
                  designed for homes, restaurants, caterers, events and
                  wholesale buyers.
                </p>

                {/* Sister brand */}
                <a
                  href="https://shaktifoodsus.com"
                  className="mt-6 inline-flex min-h-[48px] items-center justify-center gap-3 rounded-full border border-black px-5 text-sm font-black transition duration-300 hover:bg-black hover:text-white"
                >
                  <span className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full bg-white">
                    <Image
                      src="/images/logo-shakti.png"
                      alt=""
                      fill
                      sizes="28px"
                      className="object-contain p-[2px]"
                    />
                  </span>
                  <span>Shakti Foods: premium Basmati rice</span>
                  <span aria-hidden="true">→</span>
                </a>
              </div>

              {/* QUICK LINKS */}
              <div>
                <h3 className="text-lg font-black">Quick Links</h3>

                <div className="mt-6 flex flex-col items-start gap-4 text-[16px] text-black/65">
                  <Link
                    href="/"
                    className="transition hover:text-black"
                  >
                    Home
                  </Link>

                  <Link
                    href="/products"
                    className="transition hover:text-black"
                  >
                    Products
                  </Link>

                  <Link
                    href="/#wholesale"
                    className="transition hover:text-black"
                  >
                    Wholesale
                  </Link>

                  <Link
                    href="/sustainability"
                    className="transition hover:text-black"
                  >
                    Sustainability
                  </Link>

                  <Link
                    href="/about"
                    className="transition hover:text-black"
                  >
                    About
                  </Link>

                  <Link
                    href="/contact"
                    className="transition hover:text-black"
                  >
                    Contact
                  </Link>
                </div>
              </div>

              {/* CUSTOMER HELP */}
              <nav aria-label="Customer help">
                <h3 className="text-lg font-black">Help</h3>

                <div className="mt-6 flex flex-col items-start gap-4 text-[16px] text-black/65">
                  {policyNavFor("ecoware").map((item) => (
                    <Link
                      key={item.id}
                      href={`/${item.id}`}
                      className="transition hover:text-black"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </nav>

              {/* CONTACT */}
              <div>
                <h3 className="text-lg font-black">Contact</h3>

                <ul className="mt-6 grid gap-4 text-[16px] text-black/65">
                  <li>
                    <a href={contact.phoneHref} className="inline-flex items-center gap-2.5 transition hover:text-black">
                      <Phone size={17} aria-hidden="true" className="shrink-0 text-[#2f6b1f]" />
                      {contact.phone}
                    </a>
                  </li>
                  <li>
                    <a
                      href={contact.whatsappHref}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2.5 transition hover:text-black"
                    >
                      <MessageCircle size={17} aria-hidden="true" className="shrink-0 text-[#2f6b1f]" />
                      WhatsApp
                    </a>
                  </li>
                  <li>
                    <a href={contact.emailHref} className="inline-flex min-w-0 items-center gap-2.5 break-all transition hover:text-black">
                      <Mail size={17} aria-hidden="true" className="shrink-0 text-[#2f6b1f]" />
                      {contact.email}
                    </a>
                  </li>
                  <li className="text-[14px] leading-6 text-black/50">
                    {contact.hours}
                    <br />
                    {contact.location}
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Bottom footer */}
          <div className="border-t border-black/10">
            <div className="mx-auto flex max-w-[1536px] flex-col gap-3 px-6 py-6 text-sm text-black/55 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12">
              <p>© {year} Simpli Ecoware. All rights reserved.</p>

              <p className="font-semibold italic text-[#27802f]">
                Good for Earth, Good for You
              </p>
            </div>
          </div>
        </footer>
      </div>
    </CartProvider>
  );
}