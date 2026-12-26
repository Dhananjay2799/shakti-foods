import Stripe from "stripe";

/*
 * Both stores take card payments in ONE live Stripe account
 * (United5investment): SHAKTI_STRIPE_SECRET_KEY and
 * SHAKTI_STRIPE_WEBHOOK_SECRET. The env names are older than the decision to
 * share the account; the key is not Shakti-only.
 *
 * STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET are a Stripe sandbox (test)
 * account. Simpli Ecoware used it by mistake until Dec 2026, and Subscribe &
 * Save during testing. Nothing new is created there; it is kept only to look
 * up, and receive events for, sessions and subscriptions made there before.
 */
const PAYMENT_STOREFRONTS = new Set(["shakti_foods", "ecoware"]);

/** The live key, or "" when it is not configured. */
export function getLiveStripeSecretKey() {
  return String(process.env.SHAKTI_STRIPE_SECRET_KEY || "").trim();
}

function getLegacyStripeSecretKey() {
  return String(process.env.STRIPE_SECRET_KEY || "").trim();
}

export function stripeKeyForStorefront(storefront) {
  if (!PAYMENT_STOREFRONTS.has(storefront)) {
    throw new Error("Unsupported Stripe storefront.");
  }

  const key = getLiveStripeSecretKey();
  if (!key) throw new Error("Stripe checkout is not configured.");
  return key;
}

/*
 * Accounts whose webhook signatures are accepted. "storefronts" lists the
 * stores an account may fulfil; null means any (the sandbox, for events
 * about sessions and subscriptions created there before).
 */
export function stripeWebhookAccounts() {
  const accounts = [
    {
      account: "live",
      storefronts: ["shakti_foods", "ecoware"],
      key: getLiveStripeSecretKey(),
      webhookSecret: process.env.SHAKTI_STRIPE_WEBHOOK_SECRET
    },
    {
      account: "legacy",
      storefronts: null,
      key: getLegacyStripeSecretKey(),
      webhookSecret: process.env.STRIPE_WEBHOOK_SECRET
    }
  ];
  return accounts.filter(({ key, webhookSecret }) => key && webhookSecret);
}

/** Stripe clients, live account first, for objects that may be older. */
export function stripeClientsLiveFirst() {
  return [...new Set([getLiveStripeSecretKey(), getLegacyStripeSecretKey()].filter(Boolean))]
    .map((key) => new Stripe(key));
}

export function isStripeNotFound(error) {
  return error?.code === "resource_missing" || error?.statusCode === 404;
}

// A session may be in the live account or, if older, in the sandbox.
// Only retry on Stripe's explicit "not found" response.
export async function stripeForCheckoutSession(sessionId, storefront) {
  // New sessions are in the live account; older ones may be in the sandbox.
  const keys = PAYMENT_STOREFRONTS.has(storefront)
    ? [getLiveStripeSecretKey(), getLegacyStripeSecretKey()]
    : [];

  if (!keys.length || !keys[0]) {
    throw new Error("Stripe checkout is not configured for this storefront.");
  }

  for (const key of new Set(keys.filter(Boolean))) {
    const stripe = new Stripe(key);
    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      const sessionStorefront = String(session.metadata?.storefront || "").trim();
      if (sessionStorefront && sessionStorefront !== storefront) {
        throw new Error("Checkout session belongs to a different storefront.");
      }
      return stripe;
    } catch (error) {
      if (isStripeNotFound(error)) {
        continue;
      }
      throw error;
    }
  }

  throw new Error("Checkout session was not found in the configured Stripe accounts.");
}

/*
 * The name at the top of the Stripe payment page, per store. The Stripe
 * account's public business name (United5investment) is shared by both
 * stores and stays on receipts and card statements.
 */
const STORE_DISPLAY_NAMES = {
  shakti_foods: "Shakti Foods",
  ecoware: "Simpli Ecoware"
};

function isBrandingRefused(error) {
  const text = `${error?.param || ""} ${error?.message || ""}`;

  return (
    error?.type === "StripeInvalidRequestError" &&
    /branding_settings/.test(text)
  );
}

/**
 * stripe.checkout.sessions.create, showing the store's own name at the top
 * of the payment page (Stripe's branding_settings.display_name).
 *
 * branding_settings is newer than the API version this site's Stripe
 * library uses. If Stripe refuses it, the page is created exactly as before,
 * without the name, so a payment is never blocked by it. The retry uses its
 * own idempotency key, so it can never clash with the refused request.
 */
export async function createStoreCheckoutSession(
  stripe,
  storefront,
  params,
  options = {}
) {
  const displayName = STORE_DISPLAY_NAMES[storefront];

  if (!displayName) {
    return stripe.checkout.sessions.create(params, options);
  }

  try {
    return await stripe.checkout.sessions.create(
      {
        ...params,
        branding_settings: {
          ...(params.branding_settings || {}),
          display_name: displayName
        }
      },
      options
    );
  } catch (error) {
    if (!isBrandingRefused(error)) {
      throw error;
    }

    console.warn(
      "Stripe refused branding_settings; creating the payment page without the store name:",
      error?.message
    );

    return stripe.checkout.sessions.create(
      params,
      options.idempotencyKey
        ? { ...options, idempotencyKey: `${options.idempotencyKey}-plain` }
        : options
    );
  }
}
