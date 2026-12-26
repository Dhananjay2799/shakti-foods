import Stripe from "stripe";

// Keep the legacy Stripe account dedicated to Ecoware and to already-created
// historical Checkout Sessions. New Shakti orders use its own live account.
export function stripeKeyForStorefront(storefront) {
  if (storefront === "shakti_foods") {
    const key = process.env.SHAKTI_STRIPE_SECRET_KEY;
    if (!key) throw new Error("Shakti Foods Stripe checkout is not configured.");
    return key;
  }
  if (storefront === "ecoware") {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("Ecoware Stripe checkout is not configured.");
    return key;
  }
  throw new Error("Unsupported Stripe storefront.");
}

export function stripeWebhookAccounts() {
  const accounts = [
    {
      storefront: "shakti_foods",
      key: process.env.SHAKTI_STRIPE_SECRET_KEY,
      webhookSecret: process.env.SHAKTI_STRIPE_WEBHOOK_SECRET
    },
    {
      storefront: "legacy",
      key: process.env.STRIPE_SECRET_KEY,
      webhookSecret: process.env.STRIPE_WEBHOOK_SECRET
    }
  ];
  return accounts.filter(({ key, webhookSecret }) => key && webhookSecret);
}

// A session created before the account split may still be open on the old
// Stripe account. Only retry on Stripe's explicit "not found" response.
export async function stripeForCheckoutSession(sessionId, storefront) {
  const keys = storefront === "shakti_foods"
    ? [process.env.SHAKTI_STRIPE_SECRET_KEY, process.env.STRIPE_SECRET_KEY]
    : storefront === "ecoware"
      ? [process.env.STRIPE_SECRET_KEY]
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
      if (error?.code === "resource_missing" || error?.statusCode === 404) {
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
