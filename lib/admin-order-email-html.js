/*
 * Admin "new order" email layout, shared by both stores.
 *
 * Store logo with "ADMIN NOTIFICATION / New order" beside it, the order
 * number with a Paid badge, when and how it was paid, an "Open order in
 * admin" button, then Customer, Delivery, Items and the totals with a green
 * "Total paid" row. Table-based with inline styles for email clients.
 */

import { EMAIL_FONT, getEmailTheme } from "@/lib/order-receipt-email-html";

const INK = "#111827";
const LABEL = "#4b5563";
const MUTED = "#6b7280";
const LINE = "#e5e7eb";
const RULE = "#dfe3e8";
const TABLE_HEAD = "#eceff3";
const WARN = "#b45309";
const PAID_FILL = "#dcf1dc";
const PAID_TEXT = "#1b6b2a";
const TOTAL_FILL = "#e3f3e1";
const TOTAL_TEXT = "#13702a";

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

const F = `font-family:${EMAIL_FONT};`;

function rule(top = 18) {
  return `
            <tr>
              <td class="px" style="padding:${top}px 32px 0;"><div style="border-top:1px solid ${RULE};line-height:0;font-size:0;">&nbsp;</div></td>
            </tr>`;
}

function sectionHeading(iconUrl, title) {
  const icon = iconUrl
    ? `<td width="30" valign="middle" style="padding:0 8px 0 0;"><img src="${escapeHtml(iconUrl)}" width="22" height="22" alt="" style="display:block;border:0;width:22px;height:22px;"></td>`
    : "";

  return `
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>${icon}
                    <td valign="middle" style="${F}font-size:18px;line-height:24px;font-weight:700;color:${INK};">${escapeHtml(title)}</td>
                  </tr>
                </table>`;
}

/** Label / value rows; each value is HTML that is already escaped. */
function detailTable(rows) {
  return `
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:6px;border-collapse:collapse;">${rows
                  .map(([label, valueHtml], index) => {
                    // The section rule below already closes the last row.
                    const border =
                      index < rows.length - 1 ? `border-bottom:1px solid ${LINE};` : "";

                    return `
                  <tr>
                    <td width="110" valign="top" style="${F}padding:7px 10px;${border}font-size:14px;line-height:20px;color:${LABEL};white-space:nowrap;">${escapeHtml(label)}</td>
                    <td valign="top" style="${F}padding:7px 10px 7px 0;${border}font-size:14px;line-height:20px;font-weight:700;color:${INK};">${valueHtml}</td>
                  </tr>`;
                  })
                  .join("")}
                </table>`;
}

/**
 * customer: { name, email, phone }  (email/phone may be null)
 * delivery: { method, lines, emptyText }
 * items: [{ name, productId, quantity, price, total }]  (money already formatted)
 * totals: [{ label, value }]
 */
export function renderAdminOrderEmailHtml({
  storefront,
  brand,
  title,
  orderNumber,
  placedAt,
  summary,
  adminUrl,
  customer,
  delivery,
  items,
  totals,
  totalValue,
  preheader
}) {
  const t = getEmailTheme(storefront);
  const siteUrl = String(brand.siteUrl || "").replace(/\/+$/, "");
  const logoUrl = `${siteUrl}${t.logoPath}`;

  const link = (href, text) =>
    `<a href="${escapeHtml(href)}" style="color:${INK};text-decoration:none;">${escapeHtml(text)}</a>`;

  const customerRows = [
    ["Name", escapeHtml(customer.name)],
    [
      "Email",
      customer.email
        ? link(`mailto:${customer.email}`, customer.email)
        : `<span style="color:${WARN};font-weight:400;">Not provided</span>`
    ],
    [
      "Phone",
      customer.phone
        ? link(`tel:${String(customer.phone).replace(/[^\d+]/g, "")}`, customer.phone)
        : `<span style="color:${MUTED};font-weight:400;">Not provided</span>`
    ]
  ];

  // With an address: Method / Address rows. Without one, a single amber line
  // (as for a custom payment), or the method plus that line.
  const emptyNote = `<span style="color:${WARN};font-weight:400;">${escapeHtml(delivery.emptyText)}</span>`;

  const deliveryHtml = delivery.lines.length
    ? detailTable([
        ...(delivery.method ? [["Method", escapeHtml(delivery.method)]] : []),
        ["Address", delivery.lines.map(escapeHtml).join("<br>")]
      ])
    : delivery.method
      ? detailTable([
          ["Method", escapeHtml(delivery.method)],
          ["Address", emptyNote]
        ])
      : `
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td width="30" style="padding:0 8px 0 0;">&nbsp;</td>
                    <td style="${F}padding-top:2px;font-size:14px;line-height:20px;">${emptyNote}</td>
                  </tr>
                </table>`;

  const itemRows = items.length
    ? items
        .map(
          (item) => `
                  <tr>
                    <td style="${F}padding:10px;border-bottom:1px solid ${LINE};font-size:14px;line-height:20px;color:${INK};">
                      <div style="font-weight:700;">${escapeHtml(item.name)}</div>${
                        item.productId
                          ? `
                      <div style="font-size:12px;line-height:16px;color:${MUTED};">${escapeHtml(item.productId)}</div>`
                          : ""
                      }
                    </td>
                    <td align="center" style="${F}padding:10px;border-bottom:1px solid ${LINE};font-size:14px;line-height:20px;color:${INK};">${escapeHtml(item.quantity)}</td>
                    <td align="right" style="${F}padding:10px;border-bottom:1px solid ${LINE};font-size:14px;line-height:20px;color:${INK};white-space:nowrap;">${escapeHtml(item.price)}</td>
                    <td align="right" style="${F}padding:10px;border-bottom:1px solid ${LINE};font-size:14px;line-height:20px;color:${INK};white-space:nowrap;">${escapeHtml(item.total)}</td>
                  </tr>`
        )
        .join("")
    : `
                  <tr>
                    <td colspan="4" style="${F}padding:10px;border-bottom:1px solid ${LINE};font-size:14px;color:${WARN};">No items recorded</td>
                  </tr>`;

  const totalRows = totals
    .map(
      (row) => `
                      <tr>
                        <td style="${F}padding:3px 10px 3px 0;font-size:14px;line-height:20px;color:${INK};">${escapeHtml(row.label)}</td>
                        <td align="right" style="${F}padding:3px 10px;font-size:14px;line-height:20px;color:${INK};white-space:nowrap;">${escapeHtml(row.value)}</td>
                      </tr>`
    )
    .join("");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="x-apple-disable-message-reformatting">
    <title>${escapeHtml(title)} #${escapeHtml(orderNumber)}</title>
    <style>
      @media (max-width: 480px) {
        .px { padding-left: 18px !important; padding-right: 18px !important; }
        .outer { padding: 12px 8px !important; }
        .logo { width: 96px !important; }
        .logo-cell { width: 96px !important; }
        .ttl { font-size: 19px !important; line-height: 24px !important; }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background:${t.page};">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${t.page};">${escapeHtml(preheader)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${t.page};">
      <tr>
        <td class="outer" align="center" style="padding:24px 12px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#ffffff;border:1px solid ${LINE};border-radius:16px;">
            <tr>
              <td class="px" style="padding:24px 32px 0;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td class="logo-cell" valign="middle" width="${Math.round(t.logoWidth * 0.85)}" style="width:${Math.round(t.logoWidth * 0.85)}px;">
                      <img class="logo" src="${escapeHtml(logoUrl)}" width="${Math.round(t.logoWidth * 0.85)}" alt="${escapeHtml(brand.businessName)}" style="display:block;border:0;width:${Math.round(t.logoWidth * 0.85)}px;max-width:100%;height:auto;">
                    </td>
                    <td valign="middle" align="right" style="${F}padding-left:12px;">
                      <div style="font-size:11px;line-height:16px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:${INK};">Admin notification</div>
                      <div class="ttl" style="margin-top:4px;font-size:24px;line-height:30px;font-weight:700;color:${INK};">${escapeHtml(title)}</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>${rule(16)}
            <tr>
              <td class="px" style="padding:16px 32px 0;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td valign="middle" style="${F}font-size:24px;line-height:30px;font-weight:700;color:${INK};white-space:nowrap;">Order #${escapeHtml(orderNumber)}</td>
                    <td valign="middle" align="right">
                      <span style="${F}display:inline-block;padding:3px 12px;border-radius:999px;background:${PAID_FILL};font-size:14px;line-height:20px;font-weight:700;color:${PAID_TEXT};white-space:nowrap;">&#10003;&nbsp;Paid</span>
                    </td>
                  </tr>
                </table>
                <div style="${F}margin-top:4px;font-size:13px;line-height:19px;color:${MUTED};">${
                  placedAt ? `${escapeHtml(placedAt)}<br>` : ""
                }${escapeHtml(summary)}</div>
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px;">
                  <tr>
                    <td align="center" bgcolor="${t.button}" style="border-radius:6px;background:${t.button};">
                      <a href="${escapeHtml(adminUrl)}" style="${F}display:inline-block;padding:11px 24px;font-size:15px;line-height:20px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:6px;">Open order in admin</a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>${rule(18)}
            <tr>
              <td class="px" style="padding:14px 32px 0;">${sectionHeading(`${siteUrl}/images/email/icon-person.png`, "Customer")}${detailTable(customerRows)}
              </td>
            </tr>${rule(16)}
            <tr>
              <td class="px" style="padding:14px 32px 0;">${sectionHeading(`${siteUrl}/images/email/icon-pin.png`, "Delivery")}${deliveryHtml}
              </td>
            </tr>${rule(16)}
            <tr>
              <td class="px" style="padding:14px 32px 0;">${sectionHeading(null, "Items")}
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px;border-collapse:collapse;">
                  <tr>
                    <td width="100%" style="${F}padding:8px 10px;background:${TABLE_HEAD};font-size:13px;line-height:18px;font-weight:700;color:${LABEL};">Product</td>
                    <td align="center" style="${F}padding:8px 10px;background:${TABLE_HEAD};font-size:13px;line-height:18px;font-weight:700;color:${LABEL};white-space:nowrap;">Qty</td>
                    <td align="right" style="${F}padding:8px 10px;background:${TABLE_HEAD};font-size:13px;line-height:18px;font-weight:700;color:${LABEL};white-space:nowrap;">Price</td>
                    <td align="right" style="${F}padding:8px 10px;background:${TABLE_HEAD};font-size:13px;line-height:18px;font-weight:700;color:${LABEL};white-space:nowrap;">Total</td>
                  </tr>${itemRows}
                </table>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:10px;">
                  <tr>
                    <td width="50%">&nbsp;</td>
                    <td width="50%">
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${totalRows}
                      </table>
                    </td>
                  </tr>
                </table>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:10px;background:${TOTAL_FILL};border-radius:6px;">
                  <tr>
                    <td style="${F}padding:10px 10px;font-size:17px;line-height:24px;font-weight:700;color:${INK};">Total paid</td>
                    <td align="right" style="${F}padding:10px 10px;font-size:20px;line-height:26px;font-weight:700;color:${TOTAL_TEXT};white-space:nowrap;">${escapeHtml(totalValue)}</td>
                  </tr>
                </table>
              </td>
            </tr>${rule(18)}
            <tr>
              <td class="px" style="${F}padding:12px 32px 22px;font-size:12px;line-height:18px;color:${MUTED};">
                Reply to this email to contact the customer.<br>
                You're receiving this email because you're on the store's order notification list.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
