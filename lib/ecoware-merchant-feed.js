import {
  getStorefrontProducts,
  PUBLIC_STOREFRONTS
} from "@/lib/storefront-products";
import { piecesPerPack } from "@/lib/ecoware-product-text";
import { absoluteEcowareUrl, ecowareSiteUrl } from "@/lib/ecoware-structured-data";

/*
 * Google Merchant Center product feed for Simpli Ecoware (RSS 2.0 with
 * the g: namespace). Merchant Center fetches it daily, so prices, stock
 * and new products follow the website without manual uploads.
 *
 * Shipping is set in the Merchant Center account (the same rates as
 * checkout), so it isn't repeated per product.
 *
 * Images: the product pages use posters with text on them ("50 PCS
 * PACK", banners). Google Shopping rejects text over product images, so
 * the feed points to text-free crops in /images/ecoware/feed/ when one
 * exists, and to the page image otherwise.
 */

const FEED_IMAGES = {
  bowl: "/images/ecoware/feed/bowl.jpg",
  box: "/images/ecoware/feed/box.jpg",
  "plate-3cp": "/images/ecoware/feed/plate-3cp.jpg",
  "plate-9": "/images/ecoware/feed/plate-9.jpg",
  "plate-12": "/images/ecoware/feed/plate-12.jpg",
  "tray-5cp": "/images/ecoware/feed/tray-5cp.jpg"
};

function xml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function plainText(value, max = 4900) {
  return String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

/* "Tableware > Plates": our own grouping (Google also picks its category). */
function productType(title) {
  const t = String(title || "").toLowerCase();
  const kind = /bowl/.test(t)
    ? "Bowls"
    : /tray/.test(t)
      ? "Meal trays"
      : /box|clamshell|container/.test(t)
        ? "Food boxes"
        : /plate/.test(t)
          ? "Plates"
          : "Tableware";

  return `Compostable tableware > ${kind}`;
}

export function feedItem(product) {
  const price = Number(product.unitPrice || 0);
  const count = piecesPerPack(product);
  const title = String(product.title || product.name || "").trim();
  const link = absoluteEcowareUrl(`/products/${product.slug}`);
  const image = absoluteEcowareUrl(FEED_IMAGES[product.productId] || product.image);
  const description = plainText(product.description || product.shortDescription || product.subtitle);
  const inStock = product.soldOut !== true;

  return {
    id: product.productId,
    title: count && !/\bpack\b/i.test(title) ? `${title}, ${count} Pack` : title,
    description: count && !/\bpack\b/i.test(description) ? `${description} ${count} pieces per pack.` : description,
    link,
    image,
    availability: inStock ? "in_stock" : "out_of_stock",
    price: `${price.toFixed(2)} ${product.currency || "USD"}`,
    productType: productType(title),
    count
  };
}

export async function buildEcowareMerchantFeed() {
  const products = (await getStorefrontProducts(PUBLIC_STOREFRONTS.ECOWARE)).filter(
    (product) => product?.slug && Number(product.unitPrice || 0) > 0
  );

  const items = products.map(feedItem);
  const site = ecowareSiteUrl();

  const body = items
    .map(
      (item) => `
    <item>
      <g:id>${xml(item.id)}</g:id>
      <title>${xml(item.title)}</title>
      <description>${xml(item.description)}</description>
      <link>${xml(item.link)}</link>
      <g:image_link>${xml(item.image)}</g:image_link>
      <g:availability>${item.availability}</g:availability>
      <g:price>${xml(item.price)}</g:price>
      <g:condition>new</g:condition>
      <g:brand>Simpli Ecoware</g:brand>
      <g:identifier_exists>no</g:identifier_exists>
      <g:material>Sugarcane bagasse</g:material>
      <g:product_type>${xml(item.productType)}</g:product_type>${
        item.count
          ? `
      <g:unit_pricing_measure>${item.count}ct</g:unit_pricing_measure>
      <g:unit_pricing_base_measure>1ct</g:unit_pricing_base_measure>`
          : ""
      }
    </item>`
    )
    .join("");

  return {
    count: items.length,
    xml: `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Simpli Ecoware</title>
    <link>${xml(site)}</link>
    <description>Compostable sugarcane bagasse tableware from Simpli Ecoware.</description>${body}
  </channel>
</rss>
`
  };
}
