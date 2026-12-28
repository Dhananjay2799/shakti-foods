import {
  ECOWARE_STOREFRONT,
  getStorefrontBrand,
  getStorefrontSiteUrl
} from "@/lib/storefront-config";
import { ECOWARE_SHOW_RETURNS } from "@/lib/policy-nav";
import {
  merchantReturnPolicy,
  offerShippingDetails
} from "@/lib/structured-data";

/*
 * Structured data (schema.org JSON-LD) for the Simpli Ecoware site, so
 * Google can read the store, its product list and each product's price,
 * stock, pack size and shipping directly.
 *
 * The return policy is included only while the Returns page is shown
 * (ECOWARE_SHOW_RETURNS).
 */

export function ecowareSiteUrl() {
  return String(getStorefrontSiteUrl(ECOWARE_STOREFRONT) || "").replace(
    /\/+$/,
    ""
  );
}

export function absoluteEcowareUrl(path) {
  const value = String(path || "").trim();

  if (!value) {
    return null;
  }

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  return `${ecowareSiteUrl()}${value.startsWith("/") ? "" : "/"}${value}`;
}

/** Text for a <script type="application/ld+json">; "<" can't close the tag. */
export function jsonLdText(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** The store itself (home page): who sells, how to reach them, the website. */
export function ecowareOrganizationJsonLd() {
  const brand = getStorefrontBrand(ECOWARE_STOREFRONT);
  const url = ecowareSiteUrl();

  const contactPoint =
    brand.supportEmail || brand.supportPhone
      ? {
          "@type": "ContactPoint",
          contactType: "customer service",
          areaServed: "US",
          availableLanguage: "English",
          email: brand.supportEmail || undefined,
          telephone: brand.supportPhone || undefined
        }
      : undefined;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${url}/#organization`,
        name: brand.businessName,
        url,
        logo: absoluteEcowareUrl("/images/logo-ecoware.png"),
        email: brand.supportEmail || undefined,
        telephone: brand.supportPhone || undefined,
        contactPoint,
        parentOrganization: {
          "@type": "Organization",
          name: "United 5 Investment LLC",
          url: "https://united5investment.com"
        }
      },
      {
        "@type": "WebSite",
        "@id": `${url}/#website`,
        name: brand.businessName,
        url,
        publisher: { "@id": `${url}/#organization` }
      }
    ]
  };
}

/** Products page: the list of products, in the order shown. */
export function ecowareProductListJsonLd(products) {
  const items = (products || []).filter((product) => product?.slug);

  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Simpli Ecoware products",
    numberOfItems: items.length,
    itemListElement: items.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: absoluteEcowareUrl(`/products/${product.slug}`),
      name: product.title
    }))
  };
}

/**
 * One product page. `inStock` / `limitedStock` follow the page's own
 * Sold Out and Limited Stock logic; `reviews` are approved reviews only.
 */
export function ecowareProductJsonLd({
  product,
  description,
  category,
  images = [],
  packCount = null,
  inStock,
  limitedStock = false,
  reviews = []
}) {
  const url = absoluteEcowareUrl(`/products/${product.slug}`);
  const price = Number(product.unitPrice || 0);
  const currency = product.currency || "USD";

  const rated = (reviews || []).filter(
    (review) => Number(review?.rating) >= 1 && Number(review?.rating) <= 5
  );

  const average = rated.length
    ? rated.reduce((sum, review) => sum + Number(review.rating), 0) /
      rated.length
    : 0;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: product.title,
    url,
    description: description || undefined,
    image: images.map(absoluteEcowareUrl).filter(Boolean),
    sku: product.sku || undefined,
    category: category || undefined,
    material: "Sugarcane bagasse",
    brand: { "@type": "Brand", name: "Simpli Ecoware" },
    additionalProperty: packCount
      ? [
          {
            "@type": "PropertyValue",
            name: "Pieces per pack",
            value: packCount
          }
        ]
      : undefined,
    aggregateRating: rated.length
      ? {
          "@type": "AggregateRating",
          ratingValue: Number(average.toFixed(1)),
          reviewCount: rated.length,
          bestRating: 5,
          worstRating: 1
        }
      : undefined,
    review: rated.length
      ? rated.slice(0, 5).map((review) => ({
          "@type": "Review",
          author: {
            "@type": "Person",
            name:
              String(review.customer_name || "").trim() || "Verified customer"
          },
          datePublished: review.created_at
            ? String(review.created_at).slice(0, 10)
            : undefined,
          name: review.review_title || undefined,
          reviewBody: review.review_text || undefined,
          reviewRating: {
            "@type": "Rating",
            ratingValue: Number(review.rating),
            bestRating: 5,
            worstRating: 1
          }
        }))
      : undefined,
    offers:
      price > 0
        ? {
            "@type": "Offer",
            url,
            price: Number(price.toFixed(2)),
            priceCurrency: currency,
            itemCondition: "https://schema.org/NewCondition",
            availability: inStock
              ? limitedStock
                ? "https://schema.org/LimitedAvailability"
                : "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
            seller: { "@type": "Organization", name: "Simpli Ecoware" },
            // Same rates as the cart and checkout (lib/commerce.js).
            shippingDetails: offerShippingDetails(price, currency),
            hasMerchantReturnPolicy: ECOWARE_SHOW_RETURNS
              ? merchantReturnPolicy()
              : undefined
          }
        : undefined
  };
}
