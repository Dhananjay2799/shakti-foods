import { site } from "@/lib/site";
import { SHAKTI_PRIMARY_URL } from "@/lib/storefront-hosts";

/*
 * Shakti Foods and Simpli Ecoware are two separate websites served by this
 * one codebase. Anything a customer sees outside the page they are on —
 * order emails, Stripe redirects, cart recovery links — must use the
 * storefront the order belongs to, never a single shared URL or brand.
 *
 *   Shakti Foods    NEXT_PUBLIC_BASE_URL     (default https://shaktifoodsus.com)
 *   Simpli Ecoware  NEXT_PUBLIC_ECOWARE_URL  (default https://simpliecoware.vercel.app)
 *
 * Ecoware pages live under app/ecoware (route /ecoware/...), but their public
 * addresses are clean: simpliecoware.com/products, /cart, /checkout... The
 * middleware maps those to /ecoware/* on the Ecoware domain and sends old
 * /ecoware/... addresses to the clean ones. So Ecoware links never include
 * the /ecoware prefix. Only an absolute URL for a local setup where both
 * stores share one localhost origin (no NEXT_PUBLIC_ECOWARE_URL) keeps it.
 */

export const SHAKTI_STOREFRONT = "shakti_foods";
export const ECOWARE_STOREFRONT = "ecoware";

const DEFAULT_SITE_URLS = {
  [SHAKTI_STOREFRONT]: SHAKTI_PRIMARY_URL,
  [ECOWARE_STOREFRONT]: "https://simpliecoware.vercel.app"
};

// Domain verified in Resend (shaktifoodsus.com). Ecoware emails are sent
// from it too; the sending domain is allowed to differ from the website.
const DEFAULT_ORDER_EMAIL_ADDRESS = "orders@shaktifoodsus.com";

function cleanUrl(value) {
  return String(value || "")
    .trim()
    .replace(/\/+$/, "");
}

function cleanText(value) {
  return String(value || "").trim();
}

function isLocalUrl(value) {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(
    cleanUrl(value)
  );
}

function extractEmailAddress(fromValue) {
  const value = cleanText(fromValue);
  const bracketed = value.match(/<([^<>\s]+@[^<>\s]+)>/);

  if (bracketed) {
    return bracketed[1];
  }

  return /^[^\s<>@]+@[^\s<>@]+$/.test(value) ? value : null;
}

export function normalizeStorefront(storefront) {
  return cleanText(storefront) === ECOWARE_STOREFRONT
    ? ECOWARE_STOREFRONT
    : SHAKTI_STOREFRONT;
}

export function isEcowareStorefront(storefront) {
  return normalizeStorefront(storefront) === ECOWARE_STOREFRONT;
}

/** Public homepage URL of the storefront, without a trailing slash. */
export function getStorefrontSiteUrl(storefront) {
  const shaktiConfigured = cleanUrl(
    process.env.NEXT_PUBLIC_BASE_URL ||
      process.env.NEXT_PUBLIC_SITE_URL
  );

  if (isEcowareStorefront(storefront)) {
    const ecowareConfigured = cleanUrl(
      process.env.NEXT_PUBLIC_ECOWARE_URL
    );

    if (ecowareConfigured) {
      return ecowareConfigured;
    }

    // Local development serves both storefronts from one localhost origin.
    if (isLocalUrl(shaktiConfigured)) {
      return shaktiConfigured;
    }

    return DEFAULT_SITE_URLS[ECOWARE_STOREFRONT];
  }

  return (
    shaktiConfigured ||
    DEFAULT_SITE_URLS[SHAKTI_STOREFRONT]
  );
}

/*
 * Path of a storefront page for a link. The same for both stores: Ecoware
 * addresses are clean ("/checkout/success"), see the note at the top.
 */
export function getStorefrontPath(storefront, path = "/") {
  return path.startsWith("/") ? path : `/${path}`;
}

/** The app route behind an Ecoware address: "/products" -> "/ecoware/products". */
export function getEcowareRoute(path = "/") {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  return normalizedPath === "/" ? "/ecoware" : `/ecoware${normalizedPath}`;
}

/** Absolute URL of a storefront page on that storefront's own website. */
export function getStorefrontPageUrl(storefront, path = "/") {
  const siteUrl = getStorefrontSiteUrl(storefront);
  const normalizedPath = getStorefrontPath(storefront, path);

  // Local setup with one shared origin: there is no Ecoware domain to map
  // clean addresses, so point at the /ecoware route directly.
  if (
    isEcowareStorefront(storefront) &&
    !cleanUrl(process.env.NEXT_PUBLIC_ECOWARE_URL) &&
    isLocalUrl(siteUrl)
  ) {
    return `${siteUrl}${getEcowareRoute(normalizedPath)}`;
  }

  return `${siteUrl}${normalizedPath}`;
}

/*
 * Simpli Ecoware mail is sent from ECOWARE_ORDER_EMAIL_FROM, e.g.
 * "Simpli Ecoware <orders@simpliecoware.com>" (simpliecoware.com is added in
 * Resend). Without it, Ecoware mail uses the verified shaktifoodsus.com
 * address with the "Simpli Ecoware" name. If Resend ever refuses the Ecoware
 * domain, sendTransactionalEmail falls back to that verified address too.
 * Replies go to the store's support email (getStorefrontBrand().replyTo).
 */
export function getStorefrontEmailFrom(storefront) {
  if (isEcowareStorefront(storefront)) {
    const explicit = cleanText(process.env.ECOWARE_ORDER_EMAIL_FROM);

    if (explicit) {
      return explicit;
    }

    const address =
      extractEmailAddress(process.env.ORDER_EMAIL_FROM) ||
      DEFAULT_ORDER_EMAIL_ADDRESS;

    return `Simpli Ecoware <${address}>`;
  }

  return (
    cleanText(process.env.SHAKTI_ORDER_EMAIL_FROM) ||
    cleanText(process.env.ORDER_EMAIL_FROM) ||
    `Shakti Foods <${DEFAULT_ORDER_EMAIL_ADDRESS}>`
  );
}

export function getStorefrontBrand(storefront) {
  const id = normalizeStorefront(storefront);
  const siteUrl = getStorefrontSiteUrl(id);

  const supportEmail =
    id === ECOWARE_STOREFRONT
      ? cleanText(process.env.ECOWARE_SUPPORT_EMAIL) || site.supportEmail
      : cleanText(process.env.SHAKTI_SUPPORT_EMAIL) || site.email;

  const supportPhone =
    id === ECOWARE_STOREFRONT
      ? cleanText(process.env.ECOWARE_SUPPORT_PHONE) || site.phone
      : site.phone;

  return {
    storefront: id,
    businessName:
      id === ECOWARE_STOREFRONT ? "Simpli Ecoware" : "Shakti Foods",
    siteUrl,
    siteLabel: siteUrl.replace(/^https?:\/\//i, ""),
    supportEmail,
    supportPhone,
    emailFrom: getStorefrontEmailFrom(id),
    replyTo: supportEmail || undefined
  };
}
