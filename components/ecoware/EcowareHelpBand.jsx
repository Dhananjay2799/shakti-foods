"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail, MessageCircle, Phone } from "lucide-react";

/*
 * Simpli Ecoware "Need help?" band above the footer on every page: WhatsApp,
 * call and email in one tap. Hidden on the contact page, which already
 * shows all three. `contact` comes from lib/ecoware-contact.js (via the
 * layout).
 */
export default function EcowareHelpBand({ contact }) {
  const pathname = usePathname() || "";

  if (!contact || /\/contact\/?$/.test(pathname)) {
    return null;
  }

  return (
    <section aria-labelledby="ecoware-help-heading" className="border-t border-black/10 bg-[#eef3e2]">
      <div className="mx-auto flex max-w-[1536px] flex-col gap-5 px-6 py-7 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[#2f6b1f]">Need help?</p>
          <h2 id="ecoware-help-heading" className="mt-1 text-[21px] font-black tracking-[-0.03em] sm:text-[24px]">
            Questions about products or bulk orders?
          </h2>
          <p className="mt-1 text-[13px] leading-5 text-black/60">
            Talk to us {contact.hours.replace(" (Eastern Time)", " Eastern")}.{" "}
            <Link href="/ecoware/contact" className="font-semibold text-black underline-offset-2 hover:underline">
              All contact options
            </Link>
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <a
            href={contact.whatsappHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 text-sm font-bold text-white shadow-[0_8px_22px_rgba(37,211,102,0.22)] transition hover:bg-[#20bd5a]"
          >
            <MessageCircle size={18} aria-hidden="true" />
            Chat on WhatsApp
          </a>

          <a
            href={contact.phoneHref}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-black/15 bg-white px-5 text-sm font-bold transition hover:border-black/40"
          >
            <Phone size={17} aria-hidden="true" />
            Call
          </a>

          <a
            href={contact.emailHref}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-black/15 bg-white px-5 text-sm font-bold transition hover:border-black/40"
          >
            <Mail size={17} aria-hidden="true" />
            Email
          </a>
        </div>
      </div>
    </section>
  );
}
