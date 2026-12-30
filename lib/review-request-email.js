import { sendTransactionalEmail } from "@/lib/email";
import { createSignedToken } from "@/lib/signed-link";
import {
  ECOWARE_STOREFRONT,
  getStorefrontBrand,
  getStorefrontPageUrl,
  getStorefrontSiteUrl
} from "@/lib/storefront-config";
import { EMAIL_FONT, getEmailTheme } from "@/lib/order-receipt-email-html";

/*
 * "How was your rice?" email, sent once a few days after an order
 * arrives (see lib/review-request-processor.js). Each product gets a
 * "Write a review" link with a signed code, so the review is marked
 * "Verified purchase". No incentive is offered: we ask for an honest
 * review, good or bad.
 *
 * Styled like the order receipt: the store's logo and colors
 * (lib/order-receipt-email-html.js).
 */

export const REVIEW_LINK_PURPOSE = "review-link";
export const UNSUBSCRIBE_PURPOSE = "unsubscribe";
const REVIEW_LINK_DAYS = 90;

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

/* "Simpli Ecoware 240 ml Bowl" -> "240 ml Bowl", as on the receipt. */
function shortProductName(name, businessName) {
  const text = String(name || "").trim();
  const prefix = `${businessName} `;

  return text.toLowerCase().startsWith(prefix.toLowerCase()) && text.length > prefix.length
    ? text.slice(prefix.length).trim()
    : text;
}

function firstName(name) {
  const first = String(name || "").trim().split(/\s+/)[0] || "";
  return first.length > 1 && first.length <= 30 ? first : "";
}

export function reviewLinkFor({ storefront, orderId, productId, slug }) {
  const token = createSignedToken(
    REVIEW_LINK_PURPOSE,
    { o: orderId, p: productId },
    { expiresInDays: REVIEW_LINK_DAYS }
  );

  return `${getStorefrontPageUrl(storefront, `/products/${slug}`)}?review=${encodeURIComponent(token)}#reviews`;
}

export function unsubscribeLinkFor({ storefront, email }) {
  const token = createSignedToken(UNSUBSCRIBE_PURPOSE, {
    e: String(email || "").trim().toLowerCase()
  });

  // API routes sit at the root on both websites (no /ecoware prefix).
  return `${getStorefrontSiteUrl(storefront)}/api/email/unsubscribe?token=${encodeURIComponent(token)}`;
}

/**
 * products: [{ productId, name, slug }] (1–3 products from the order).
 */
export function buildReviewRequestEmail({ storefront, orderId, customerName, email, products }) {
  const brand = getStorefrontBrand(storefront);
  const isEcoware = brand.storefront === ECOWARE_STOREFRONT;
  const hello = firstName(customerName);

  const subject = isEcoware
    ? "How are you liking your Simpli Ecoware order?"
    : "How was your Shakti Foods rice?";
  const heading = isEcoware ? "How is your order working out?" : "How was your rice?";
  const intro = isEcoware
    ? `Thank you for ordering from Simpli Ecoware. We hope everything arrived in good shape and is working well for you.`
    : `Thank you for ordering from Shakti Foods. We hope your rice cooked up fluffy and fragrant.`;
  const ask =
    "Would you take a minute to share your honest opinion? Good or bad, every review helps other customers decide, and helps a small family business improve.";

  const lines = products.map((product) => ({
    ...product,
    url: reviewLinkFor({ storefront: brand.storefront, orderId, productId: product.productId, slug: product.slug })
  }));
  const unsubscribeUrl = unsubscribeLinkFor({ storefront: brand.storefront, email });

  const t = getEmailTheme(brand.storefront);
  const siteUrl = String(brand.siteUrl || "").replace(/\/+$/, "");
  const logoUrl = `${siteUrl}${t.logoPath}`;
  const logoWidth = Math.round(t.logoWidth * 0.85);
  const F = `font-family:${EMAIL_FONT};`;

  const productRows = lines
    .map(
      (line, index) => `
                  <tr>
                    <td valign="middle" style="${F}padding:14px 12px 14px 0;${index ? `border-top:1px solid ${t.line};` : ""}font-size:15px;line-height:21px;font-weight:700;color:${t.ink};">${escapeHtml(shortProductName(line.name, brand.businessName))}</td>
                    <td valign="middle" align="right" style="padding:14px 0;${index ? `border-top:1px solid ${t.line};` : ""}">
                      <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="right">
                        <tr>
                          <td bgcolor="${t.button}" style="border-radius:6px;background:${t.button};">
                            <a href="${escapeHtml(line.url)}" style="${F}display:inline-block;padding:10px 18px;font-size:14px;line-height:18px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:6px;white-space:nowrap;">Write a review</a>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>`
    )
    .join("");

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="x-apple-disable-message-reformatting">
    <title>${escapeHtml(subject)}</title>
    <style>
      @media (max-width: 480px) {
        .px { padding-left: 18px !important; padding-right: 18px !important; }
        .outer { padding: 12px 8px !important; }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background:${t.page};">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${t.page};">${escapeHtml(intro)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${t.page};">
      <tr>
        <td class="outer" align="center" style="padding:24px 12px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#ffffff;border:1px solid ${t.line};border-radius:16px;">
            <tr>
              <td class="px" style="padding:24px 32px 0;">
                <a href="${escapeHtml(siteUrl)}" style="text-decoration:none;">
                  <img src="${escapeHtml(logoUrl)}" width="${logoWidth}" alt="${escapeHtml(brand.businessName)}" style="display:block;border:0;width:${logoWidth}px;max-width:100%;height:auto;">
                </a>
              </td>
            </tr>
            <tr>
              <td class="px" style="padding:18px 32px 0;"><div style="border-top:1px solid ${t.rule};line-height:0;font-size:0;">&nbsp;</div></td>
            </tr>
            <tr>
              <td class="px" style="${F}padding:22px 32px 0;">
                <div style="font-size:22px;line-height:24px;letter-spacing:3px;color:#f2b01e;">&#9733;&#9733;&#9733;&#9733;&#9733;</div>
                <div style="margin-top:8px;font-size:24px;line-height:30px;font-weight:700;color:${t.accent};">${escapeHtml(heading)}</div>
                <div style="margin-top:12px;font-size:15px;line-height:23px;color:${t.body};">${hello ? `Hi ${escapeHtml(hello)},` : "Hi there,"}</div>
                <div style="margin-top:10px;font-size:15px;line-height:23px;color:${t.body};">${escapeHtml(intro)}</div>
                <div style="margin-top:10px;font-size:15px;line-height:23px;color:${t.body};">${escapeHtml(ask)}</div>
              </td>
            </tr>
            <tr>
              <td class="px" style="padding:18px 32px 0;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${t.line};border-bottom:1px solid ${t.line};border-collapse:collapse;">${productRows}
                </table>
              </td>
            </tr>
            <tr>
              <td class="px" style="${F}padding:18px 32px 0;font-size:14px;line-height:21px;color:${t.muted};">
                Something not right with your order? Just reply to this email and we'll make it right.
              </td>
            </tr>
            <tr>
              <td class="px" style="padding:22px 32px 0;"><div style="border-top:1px solid ${t.rule};line-height:0;font-size:0;">&nbsp;</div></td>
            </tr>
            <tr>
              <td class="px" align="center" style="${F}padding:14px 32px 24px;font-size:12px;line-height:19px;color:${t.muted};">
                <a href="${escapeHtml(siteUrl)}" style="color:${t.muted};text-decoration:none;">${escapeHtml(brand.businessName)} &middot; ${escapeHtml(brand.siteLabel)}</a><br>
                You're getting this because you ordered from us.
                <a href="${escapeHtml(unsubscribeUrl)}" style="color:${t.muted};">Unsubscribe from review requests</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    heading,
    "",
    hello ? `Hi ${hello},` : "Hi there,",
    "",
    intro,
    "",
    ask,
    "",
    ...lines.map((line) => `${line.name}\nWrite a review: ${line.url}\n`),
    "Something not right with your order? Just reply to this email and we'll make it right.",
    "",
    `${brand.businessName} — ${brand.siteUrl}`,
    `Unsubscribe from review requests: ${unsubscribeUrl}`
  ].join("\n");

  return {
    subject,
    html,
    text,
    from: brand.emailFrom,
    replyTo: brand.replyTo,
    unsubscribeUrl,
    links: lines.map((line) => line.url)
  };
}

export async function sendReviewRequestEmailSafely({ orderId, storefront, customerName, email, products }) {
  const recipient = String(email || "").trim().toLowerCase();

  if (!recipient || !products?.length) {
    return { sent: false, skipped: true, reason: "nothing_to_send" };
  }

  try {
    const message = buildReviewRequestEmail({
      storefront,
      orderId,
      customerName,
      email: recipient,
      products
    });

    const result = await sendTransactionalEmail({
      from: message.from,
      replyTo: message.replyTo,
      to: recipient,
      subject: message.subject,
      html: message.html,
      text: message.text,
      headers: {
        "List-Unsubscribe": `<${message.unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click"
      },
      idempotencyKey: `review-request-${orderId}`
    });

    console.log("Review request email sent:", { orderId, storefront, result });

    return { sent: true, result };
  } catch (error) {
    console.error("Review request email failed:", {
      orderId,
      message: error instanceof Error ? error.message : String(error)
    });

    return { sent: false, skipped: false, reason: "send_failed" };
  }
}
