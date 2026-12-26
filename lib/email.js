import { Resend } from "resend";

import {
  getStorefrontEmailFrom
} from "@/lib/storefront-config";

let resendClient;

function getResend() {
  if (!process.env.RESEND_API_KEY) {
    throw new Error(
      "RESEND_API_KEY is not configured."
    );
  }

  if (!resendClient) {
    resendClient = new Resend(
      process.env.RESEND_API_KEY
    );
  }

  return resendClient;
}

// Default sender for emails that don't pass their own `from`:
// SHAKTI_ORDER_EMAIL_FROM / ORDER_EMAIL_FROM, else orders@shaktifoodsus.com.
function getFromAddress() {
  return getStorefrontEmailFrom("shakti_foods");
}

/**
 * `from` and `replyTo` are optional. Storefront emails pass them so Shakti
 * Foods and Simpli Ecoware mail is sent under the right brand; other callers
 * keep the ORDER_EMAIL_FROM default.
 */
function emailAddressOf(from) {
  const value = String(from || "").trim();
  const match = value.match(/<([^>]+)>/);

  return (match ? match[1] : value).trim().toLowerCase();
}

function displayNameOf(from) {
  const match = String(from || "").match(/^\s*"?([^"<]*?)"?\s*</);

  return match ? match[1].trim() : "";
}

// Resend refuses a sender whose domain is not (or no longer) verified.
function isUnverifiedSenderError(error) {
  return /not verified|verify your domain/i.test(
    String(error?.message || "")
  );
}

async function sendWithResend(resend, payload, idempotencyKey) {
  return resend.emails.send(
    payload,
    idempotencyKey ? { idempotencyKey } : undefined
  );
}

export async function sendTransactionalEmail({
  from,
  replyTo,
  to,
  subject,
  html,
  text,
  // Optional extra headers (e.g. List-Unsubscribe).
  headers,
  idempotencyKey
}) {
  if (!to) {
    throw new Error(
      "Email recipient is required."
    );
  }

  const resend = getResend();
  const sender = String(from || "").trim() || getFromAddress();

  const payload = {
    from: sender,
    to: Array.isArray(to) ? to : [to],
    ...(replyTo ? { replyTo } : {}),
    subject,
    html,
    text,
    ...(headers ? { headers } : {})
  };

  let { data, error } = await sendWithResend(
    resend,
    payload,
    idempotencyKey
  );

  /*
   * A store's own sending domain (e.g. orders@simpliecoware.com) that Resend
   * has not verified, or no longer does: send it anyway from the default,
   * verified address, keeping the store's display name, so a customer never
   * misses an email because of DNS.
   */
  if (error && isUnverifiedSenderError(error)) {
    const fallbackAddress = emailAddressOf(getFromAddress());

    if (fallbackAddress && fallbackAddress !== emailAddressOf(sender)) {
      const name = displayNameOf(sender);

      console.warn(
        "Email sender domain is not verified in Resend; sending from",
        fallbackAddress
      );

      ({ data, error } = await sendWithResend(
        resend,
        {
          ...payload,
          from: name ? `${name} <${fallbackAddress}>` : fallbackAddress
        },
        idempotencyKey ? `${idempotencyKey}-fallback` : undefined
      ));
    }
  }

  if (error) {
    throw new Error(
      error.message ||
        "Unable to send transactional email."
    );
  }

  return data;
}
