import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Clock,
  LifeBuoy,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Receipt,
  Sprout
} from "lucide-react";
import { getEcowareContact } from "@/lib/ecoware-contact";

/*
 * Simpli Ecoware contact page (/contact on the Ecoware site). Call, WhatsApp
 * and email, the hours and the pickup location, then shortcuts to the pages
 * that answer the most common requests (quote, samples, order help, paying
 * an invoice). Contact details come from lib/ecoware-contact.js.
 */

export const metadata = {
  title: "Contact Us",
  description:
    "Contact Simpli Ecoware by phone, WhatsApp or email about compostable plates, bowls, trays, orders, free samples and wholesale pricing.",
  // Clean address on the Ecoware domain (base set in app/ecoware/layout.jsx).
  alternates: { canonical: "/contact" }
};

const GREEN = "#1f4d2b";

export default function EcowareContactPage() {
  const contact = getEcowareContact();

  const channels = [
    {
      label: "Call us",
      value: contact.phone,
      action: "Call now",
      href: contact.phoneHref,
      Icon: Phone
    },
    {
      label: "WhatsApp",
      value: contact.phone,
      action: "Start a chat",
      href: contact.whatsappHref,
      Icon: MessageCircle,
      external: true,
      whatsapp: true
    },
    {
      label: "Email",
      value: contact.email,
      action: "Send an email",
      href: contact.emailHref,
      Icon: Mail
    }
  ];

  const shortcuts = [
    {
      title: "Bulk & wholesale pricing",
      text: "Tell us what you need and how much. We'll send a custom quote.",
      href: "/wholesale/quote",
      Icon: Building2
    },
    {
      title: "Free samples",
      text: "Try our plates, bowls and trays before a larger order.",
      href: "/sample-requests",
      Icon: Sprout
    },
    {
      title: "Order help",
      text: "Shipping, delivery times, payments and other questions.",
      href: "/faq",
      Icon: LifeBuoy
    },
    {
      title: "Pay an invoice",
      text: "Pay a quote or an agreed amount by card or Zelle.",
      href: "/checkout/custom-amount",
      Icon: Receipt
    }
  ];

  return (
    <div className="bg-[#f8f6ef] text-black">
      <section className="mx-auto max-w-[1440px] px-5 pb-14 pt-[100px] sm:px-8 sm:pb-16 sm:pt-[112px] lg:px-12 lg:pb-20 lg:pt-[110px]">
        <p className="text-[11px] font-black uppercase tracking-[0.28em] text-black/45">
          Simpli Ecoware
        </p>

        <h1 className="mt-3 text-[44px] font-black leading-none tracking-[-0.05em] sm:text-[56px] lg:text-[68px]">
          Contact us
        </h1>

        <p className="mt-5 max-w-2xl text-[16px] leading-7 text-black/60 sm:text-[17px] sm:leading-8">
          Questions about a product, an order, samples or bulk pricing? Call,
          chat or email us. We&apos;re available {contact.hours.replace(", every day", "")},
          every day.
        </p>

        {/* Call · WhatsApp · Email */}
        <ul className="mt-9 grid gap-4 md:grid-cols-3">
          {channels.map((channel) => (
            <li key={channel.label}>
              <a
                href={channel.href}
                {...(channel.external ? { target: "_blank", rel: "noreferrer" } : {})}
                className="group flex h-full flex-col rounded-[24px] border border-black/[0.07] bg-white p-6 shadow-[0_10px_30px_rgba(38,24,18,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_40px_rgba(38,24,18,0.10)]"
              >
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: channel.whatsapp ? "#25D366" : GREEN }}
                >
                  <channel.Icon size={22} aria-hidden="true" />
                </span>

                <span className="mt-5 text-[13px] font-bold uppercase tracking-[0.16em] text-black/45">
                  {channel.label}
                </span>

                <span className="mt-1 break-words text-[19px] font-black">
                  {channel.value}
                </span>

                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#2f6b1f]">
                  {channel.action}
                  {channel.external ? (
                    <ArrowUpRight size={16} aria-hidden="true" />
                  ) : (
                    <ArrowRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
                  )}
                  {channel.external ? <span className="sr-only"> (opens WhatsApp)</span> : null}
                </span>
              </a>
            </li>
          ))}
        </ul>

        {/* Hours · location */}
        <ul className="mt-4 grid gap-4 md:grid-cols-2">
          <li className="flex items-start gap-4 rounded-[20px] bg-[#eef3e2] px-5 py-4">
            <Clock size={22} aria-hidden="true" className="mt-0.5 shrink-0" style={{ color: GREEN }} />
            <span className="text-[15px] leading-6">
              <span className="block font-bold">Hours</span>
              <span className="text-black/65">{contact.hours}</span>
            </span>
          </li>

          <li className="flex items-start gap-4 rounded-[20px] bg-[#eef3e2] px-5 py-4">
            <MapPin size={22} aria-hidden="true" className="mt-0.5 shrink-0" style={{ color: GREEN }} />
            <span className="text-[15px] leading-6">
              <span className="block font-bold">{contact.location}</span>
              <span className="text-black/65">
                We ship across the United States. Free local pickup can be
                chosen at checkout.
              </span>
            </span>
          </li>
        </ul>

        {/* Shortcuts */}
        <h2 className="mt-14 text-[26px] font-black tracking-[-0.035em] sm:text-[30px]">
          What can we help with?
        </h2>

        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {shortcuts.map((item) => (
            <li key={item.title}>
              <Link
                href={item.href}
                className="group flex h-full flex-col rounded-[22px] border border-black/[0.07] bg-white p-5 transition hover:border-[#1f4d2b]/30 hover:shadow-[0_12px_30px_rgba(38,24,18,0.08)]"
              >
                <item.Icon size={24} aria-hidden="true" style={{ color: GREEN }} />

                <span className="mt-4 text-[17px] font-black tracking-[-0.02em]">{item.title}</span>

                <span className="mt-1.5 flex-1 text-sm leading-6 text-black/60">{item.text}</span>

                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#2f6b1f]">
                  Go
                  <ArrowRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
