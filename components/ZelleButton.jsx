"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, MessageCircle, Phone, X } from "lucide-react";
import { ZELLE, isZelleConfigured } from "@/lib/zelle";
import { site, whatsappLink } from "@/lib/site";
import { trackEvent } from "@/lib/analytics";

/*
 * "Zelle" button + pop-up with the Zelle details, QR code and the amount
 * to send. Nothing is charged or saved by the website: the customer pays
 * in their bank's app, then sends their order on WhatsApp (pre-filled).
 *
 * amountCents  amount to send (0 = not known yet)
 * orderLines   e.g. ["1 × Shakti Foods Premium Basmati Rice – 20 lb"]
 * details      extra lines for the WhatsApp message, e.g. { Name: "…" }
 * className    shape and padding to match the page's card button
 * storefront   "shakti_foods" or "ecoware": the pop-up's look and the
 *              store named in the WhatsApp message
 */

// Pop-up look per store. The Zelle button itself stays Zelle purple.
const THEMES = {
  shakti_foods: {
    brandName: site.name,
    dialog: "rounded-2xl",
    title: "text-xl font-bold",
    amountBox: "rounded-xl bg-[#F4EEFD]",
    amountLabel: "text-[#6D1ED4]",
    box: "rounded-xl",
    primary: "rounded-xl bg-[#128C4B] hover:bg-[#0E733D]",
    secondary: "rounded-xl"
  },
  ecoware: {
    brandName: "Simpli Ecoware",
    dialog: "rounded-[1.75rem]",
    title: "font-display text-2xl font-bold",
    amountBox: "rounded-2xl bg-[#f1f8f1]",
    amountLabel: "text-[#27802f]",
    box: "rounded-2xl",
    primary: "rounded-full bg-[#27802f] hover:bg-[#1f6a26]",
    secondary: "rounded-full"
  }
};

function money(cents) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

function CopyButton({ value, label }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy ${label}`}
      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-black/15 px-3 py-1.5 text-xs font-bold text-black transition hover:bg-black/5"
    >
      {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export default function ZelleButton({
  amountCents = 0,
  orderLines = [],
  details = {},
  className = "rounded-xl py-3.5",
  disabled = false,
  storefront = "shakti_foods"
}) {
  const theme = THEMES[storefront] || THEMES.shakti_foods;
  const dialogRef = useRef(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!isZelleConfigured()) {
    return null;
  }

  const amount = amountCents > 0 ? money(amountCents) : "";

  const message = [
    `Hi ${theme.brandName}, I paid${amount ? ` ${amount}` : ""} by Zelle.`,
    ...(orderLines.length ? ["", "Order:", ...orderLines] : []),
    ...Object.entries(details)
      .filter(([, value]) => String(value || "").trim())
      .map(([key, value]) => `${key}: ${String(value).trim()}`)
  ].join("\n");

  function openDetails() {
    setOpen(true);
    trackEvent("zelle_details_opened", {
      storefront,
      ...(amountCents > 0 ? { currency: "USD", value: amountCents / 100 } : {})
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={openDetails}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-label="Pay with Zelle"
        className={`block w-full bg-[#6D1ED4] px-6 transition hover:bg-[#5A17B3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D1ED4] disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      >
        {/* Official Zelle logo (from the bank's Zelle QR PDF), white version. */}
        <span className="flex h-7 items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/zelle-logo-white.png" alt="" width={59} height={24} className="h-6 w-auto" />
        </span>
      </button>

      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          // Click on the dark backdrop closes it.
          if (event.target === dialogRef.current) {
            setOpen(false);
          }
        }}
        aria-labelledby="zelle-title"
        className={`w-[min(92vw,420px)] max-h-[92vh] overflow-y-auto bg-white p-0 text-black shadow-xl backdrop:bg-black/50 ${theme.dialog}`}
      >
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <h2 id="zelle-title" className={theme.title}>
              Pay with Zelle
            </h2>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="-mr-2 -mt-1 grid h-9 w-9 place-items-center rounded-full transition hover:bg-black/5"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          {amount ? (
            <div className={`mt-4 px-4 py-3 text-center ${theme.amountBox}`}>
              <div className={`text-xs font-bold uppercase tracking-[.14em] ${theme.amountLabel}`}>Amount to send</div>
              <div className="mt-1 text-3xl font-extrabold tabular-nums">{amount}</div>
            </div>
          ) : null}

          {ZELLE.qrImage ? (
            <figure className="mt-4 flex flex-col items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ZELLE.qrImage}
                alt={`Zelle QR code for ${ZELLE.name}`}
                width={208}
                height={208}
                className={`h-52 w-52 border border-black/10 object-contain p-2 ${theme.box}`}
              />
              <figcaption className="mt-2 text-xs text-black/60">Scan with your bank&apos;s app</figcaption>
            </figure>
          ) : null}

          <dl className={`mt-4 divide-y divide-black/10 border border-black/10 ${theme.box}`}>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <dt className="text-xs font-semibold text-black/55">Send to</dt>
                <dd className="truncate font-bold">{ZELLE.name}</dd>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <dt className="text-xs font-semibold text-black/55">Zelle email or phone</dt>
                <dd className="break-all font-bold">{ZELLE.handle}</dd>
              </div>
              <CopyButton value={ZELLE.handle} label="Zelle email or phone" />
            </div>
          </dl>

          <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm leading-6 text-black/75">
            <li>Open your bank&apos;s app and choose Zelle.</li>
            <li>
              Send {amount ? <strong className="text-black">{amount}</strong> : "the amount"} to{" "}
              <strong className="text-black">{ZELLE.name}</strong>
              {ZELLE.qrImage ? ", or scan the QR code" : ""}.
            </li>
            <li>In the memo, write your name and phone number.</li>
            <li>Send us your order on WhatsApp so we can ship it.</li>
          </ol>

          <div className="mt-5 grid gap-2">
            <a
              href={whatsappLink(message)}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white transition ${theme.primary}`}
            >
              <MessageCircle size={18} aria-hidden="true" />
              Send my order on WhatsApp
            </a>
            <a
              href={`tel:${site.phoneRaw}`}
              className={`inline-flex items-center justify-center gap-2 border border-black/15 px-5 py-3 text-sm font-bold text-black transition hover:bg-black/5 ${theme.secondary}`}
            >
              <Phone size={16} aria-hidden="true" />
              Call {site.phone}
            </a>
          </div>

          <p className="mt-4 text-center text-xs leading-5 text-black/55">
            Your order isn&apos;t placed until we receive your Zelle payment and your order message.
          </p>
        </div>
      </dialog>
    </>
  );
}
