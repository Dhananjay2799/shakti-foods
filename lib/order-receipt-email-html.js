/*
 * Receipt-style order confirmation, in each store's own logo and colors.
 *
 * A simple, table-based layout that renders the same in Gmail, Outlook and
 * Apple Mail: logo and "Receipt / Order #" header, thank-you line, an
 * Item / Qty / Amount table, totals, a highlighted "Total · Paid" row, the
 * shipping address and a contact footer. All styles are inline.
 */

const THEMES = {
  shakti_foods: {
    logoPath: "/images/email/shakti-foods-logo.png",
    logoWidth: 120,
    logoHeight: 119,
    ink: "#1c1917",
    body: "#292524",
    muted: "#57534e",
    accent: "#b01414",
    button: "#cc1016",
    headerFill: "#f4ecdd",
    totalFill: "#fbf0df",
    line: "#ece3d2",
    rule: "#e0d3bb",
    page: "#f7f3ea"
  },
  ecoware: {
    logoPath: "/images/email/simpli-ecoware-logo.png",
    logoWidth: 140,
    logoHeight: 114,
    ink: "#0b1f3a",
    body: "#1f2937",
    muted: "#4b5563",
    accent: "#1e6b23",
    button: "#1e6b23",
    headerFill: "#e9edf2",
    totalFill: "#e8f5e3",
    line: "#e3e7ec",
    rule: "#d3d9e0",
    page: "#f2f5f1"
  }
};

export const EMAIL_FONT =
  "'Segoe UI',Roboto,'Helvetica Neue',Helvetica,Arial,sans-serif";

const FONT = EMAIL_FONT;

/** Logo, colors and lines of a store's emails (Simpli Ecoware by default). */
export function getEmailTheme(storefront) {
  return THEMES[storefront] || THEMES.ecoware;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

/*
 * Product names end in a size ("– 20 lb", "(50 pack)"). That ending is kept
 * on one line, so a narrow screen never leaves "lb" or "pack)" on its own.
 */
function itemNameHtml(name) {
  const text = String(name ?? "");
  const match = text.match(
    /^(.+?)((?:[\s\u00a0][–-][\s\u00a0]|[\s\u00a0]\()[^–(]*)$/
  );

  if (!match) {
    return escapeHtml(text);
  }

  return `${escapeHtml(match[1])}<span style="white-space:nowrap;">${escapeHtml(match[2])}</span>`;
}

export function hasReceiptTheme(storefront) {
  return Object.hasOwn(THEMES, String(storefront || ""));
}

/** "123 Sample Street" and "Fort Lauderdale, FL 33326, US" as two lines. */
export function splitAddressLines(address) {
  if (!address) {
    return [];
  }

  const street = [address.line1, address.line2]
    .map((part) => String(part || "").trim())
    .filter(Boolean)
    .join(", ");

  const region = [address.state, address.postal_code]
    .map((part) => String(part || "").trim())
    .filter(Boolean)
    .join(" ");

  const place = [address.city, region, address.country]
    .map((part) => String(part || "").trim())
    .filter(Boolean)
    .join(", ");

  return [street, place].filter(Boolean);
}

/**
 * rows: [{ name, quantity, amount }] (amount already formatted)
 * totals: [{ label, value, highlight? }] shown above the Total row
 * notes: extra HTML blocks (e.g. the Subscribe & Save plan), already escaped
 */
export function renderReceiptEmailHtml({
  storefront,
  brand,
  recordLabel,
  recordNumber,
  heading,
  greetingName,
  intro,
  preheader,
  rows,
  totals,
  totalLabel = "Total",
  totalValue,
  paidLabel = "Paid",
  shipping = null,
  notesHtml = ""
}) {
  const t = THEMES[storefront] || THEMES.ecoware;
  const siteUrl = String(brand.siteUrl || "").replace(/\/+$/, "");
  const logoUrl = `${siteUrl}${t.logoPath}`;

  const cell = `font-family:${FONT};`;

  const itemRows = rows
    .map(
      (row) => `
                <tr>
                  <td style="${cell}padding:11px 12px;border-bottom:1px solid ${t.line};font-size:14px;line-height:20px;color:${t.body};">${itemNameHtml(row.name)}</td>
                  <td align="center" style="${cell}padding:11px 10px;border-bottom:1px solid ${t.line};font-size:14px;line-height:20px;color:${t.body};">${escapeHtml(row.quantity)}</td>
                  <td align="right" style="${cell}padding:11px 12px;border-bottom:1px solid ${t.line};font-size:14px;line-height:20px;color:${t.body};white-space:nowrap;">${escapeHtml(row.amount)}</td>
                </tr>`
    )
    .join("");

  const totalRows = totals
    .map(
      (row) => `
                <tr>
                  <td style="${cell}padding:3px 12px 3px 0;font-size:14px;line-height:20px;color:${t.body};">${escapeHtml(row.label)}</td>
                  <td align="right" style="${cell}padding:3px 12px;font-size:14px;line-height:20px;color:${row.highlight ? t.accent : t.body};white-space:nowrap;">${escapeHtml(row.value)}</td>
                </tr>`
    )
    .join("");

  const shippingHtml = shipping
    ? `
          <tr>
            <td class="px" style="${cell}padding:20px 32px 0;font-size:14px;line-height:22px;color:${t.body};">
              <div style="font-weight:700;color:${t.ink};">${escapeHtml(shipping.title)}</div>
              ${shipping.lines
                .map((line) => `<div>${escapeHtml(line)}</div>`)
                .join("")}
              ${
                shipping.note
                  ? `<div style="margin-top:14px;">${escapeHtml(shipping.note)}</div>`
                  : ""
              }
            </td>
          </tr>`
    : "";

  const contactParts = [];

  if (brand.supportEmail) {
    contactParts.push(
      `<a href="mailto:${escapeHtml(brand.supportEmail)}" style="color:${t.body};text-decoration:none;white-space:nowrap;">${escapeHtml(brand.supportEmail)}</a>`
    );
  }

  if (brand.supportPhone) {
    const tel = String(brand.supportPhone).replace(/[^\d+]/g, "");
    contactParts.push(
      `<a href="tel:${escapeHtml(tel)}" style="color:${t.body};text-decoration:none;white-space:nowrap;">${escapeHtml(brand.supportPhone)}</a>`
    );
  }

  const contactHtml = contactParts.length
    ? `
              <div>Questions? Contact us at</div>
              <div>${contactParts.join(` &nbsp;|&nbsp; `)}</div>`
    : "";

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="x-apple-disable-message-reformatting">
    <title>${escapeHtml(brand.businessName)} receipt</title>
    <style>
      @media (max-width: 480px) {
        .px { padding-left: 18px !important; padding-right: 18px !important; }
        .outer { padding: 12px 8px !important; }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background:${t.page};">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${t.page};">${escapeHtml(preheader)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${t.page};">
      <tr>
        <td class="outer" align="center" style="padding:24px 12px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#ffffff;border:1px solid ${t.line};border-radius:16px;">
            <tr>
              <td class="px" style="padding:26px 32px 0;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td valign="middle">
                      <a href="${escapeHtml(siteUrl)}" style="text-decoration:none;">
                        <img src="${escapeHtml(logoUrl)}" width="${t.logoWidth}" height="${t.logoHeight}" alt="${escapeHtml(brand.businessName)}" style="display:block;border:0;width:${t.logoWidth}px;max-width:100%;height:auto;">
                      </a>
                    </td>
                    <td valign="middle" align="right" style="${cell}">
                      <div style="font-size:28px;line-height:34px;font-weight:700;color:${t.ink};">Receipt</div>
                      <div style="font-size:16px;line-height:24px;color:${t.ink};white-space:nowrap;">${escapeHtml(recordLabel)} #${escapeHtml(recordNumber)}</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td class="px" style="padding:18px 32px 0;"><div style="border-top:1px solid ${t.rule};line-height:0;font-size:0;">&nbsp;</div></td>
            </tr>
            <tr>
              <td class="px" style="${cell}padding:20px 32px 0;">
                <div style="font-size:22px;line-height:28px;font-weight:700;color:${t.accent};">${escapeHtml(heading)}</div>
                <div style="margin-top:8px;font-size:15px;line-height:22px;color:${t.body};">Hi ${escapeHtml(greetingName)},<br>${escapeHtml(intro)}</div>
              </td>
            </tr>${notesHtml}
            <tr>
              <td class="px" style="padding:20px 32px 0;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                  <tr>
                    <td width="100%" style="${cell}padding:9px 12px;background:${t.headerFill};font-size:14px;line-height:20px;font-weight:700;color:${t.ink};">Item</td>
                    <td align="center" style="${cell}padding:9px 10px;white-space:nowrap;background:${t.headerFill};font-size:14px;line-height:20px;font-weight:700;color:${t.ink};">Qty</td>
                    <td align="right" style="${cell}padding:9px 12px;white-space:nowrap;background:${t.headerFill};font-size:14px;line-height:20px;font-weight:700;color:${t.ink};">Amount</td>
                  </tr>${itemRows}
                </table>
              </td>
            </tr>
            <tr>
              <td class="px" style="padding:12px 32px 0;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td width="50%">&nbsp;</td>
                    <td width="50%">
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${totalRows}
                      </table>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td class="px" style="padding:12px 32px 0;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${t.totalFill};border-radius:8px;">
                  <tr>
                    <td valign="middle" style="${cell}padding:12px 12px;">
                      <span style="font-size:19px;line-height:26px;font-weight:700;color:${t.ink};vertical-align:middle;">${escapeHtml(totalLabel)}</span>
                      &nbsp;
                      <span style="display:inline-block;vertical-align:middle;padding:2px 10px;border:1px solid ${t.accent};border-radius:999px;background:#ffffff;font-size:12px;line-height:16px;font-weight:700;color:${t.accent};">&#10004;&nbsp;${escapeHtml(paidLabel)}</span>
                    </td>
                    <td valign="middle" align="right" style="${cell}padding:12px 12px;font-size:22px;line-height:28px;font-weight:700;color:${t.accent};white-space:nowrap;">${escapeHtml(totalValue)}</td>
                  </tr>
                </table>
              </td>
            </tr>${shippingHtml}
            <tr>
              <td class="px" style="padding:22px 32px 0;"><div style="border-top:1px solid ${t.rule};line-height:0;font-size:0;">&nbsp;</div></td>
            </tr>
            <tr>
              <td class="px" align="center" style="${cell}padding:14px 32px 24px;font-size:13px;line-height:21px;color:${t.body};">${contactHtml}
              <div><a href="${escapeHtml(siteUrl)}" style="color:${t.body};text-decoration:none;">${escapeHtml(brand.businessName)} &middot; ${escapeHtml(brand.siteLabel)}</a></div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

/** A plain block (e.g. the Subscribe & Save plan) in the receipt's style. */
export function renderReceiptNoteHtml(storefront, title, lines) {
  const t = THEMES[storefront] || THEMES.ecoware;

  return `
            <tr>
              <td class="px" style="padding:16px 32px 0;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${t.totalFill};border-radius:8px;">
                  <tr>
                    <td style="font-family:${FONT};padding:12px 14px;font-size:14px;line-height:21px;color:${t.body};">
                      <div style="font-weight:700;color:${t.accent};">${escapeHtml(title)}</div>
                      ${lines.map((line) => `<div style="margin-top:4px;">${escapeHtml(line)}</div>`).join("")}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>`;
}
