import Link from "next/link";
import { notFound } from "next/navigation";

import {
  getStorefrontProductBySlug,
  getStorefrontProducts,
  PUBLIC_STOREFRONTS
} from "@/lib/storefront-products";
import { createSupabaseAdmin } from "@/lib/supabase-admin";

import EcowareBuyBox from "@/components/ecoware/EcowareBuyBox";
import EcowareVolumePricing from "@/components/ecoware/EcowareVolumePricing";
import EcowareShippingInfo from "@/components/ecoware/EcowareShippingInfo";
import { displayTitle, packSummary, pieceName, piecesPerPack } from "@/lib/ecoware-product-text";
import { ecowareProductJsonLd, jsonLdText } from "@/lib/ecoware-structured-data";

/*
 * Product sections shared with Shakti Foods product pages. They are rendered
 * unchanged; Ecoware only supplies its own links and fonts around them.
 */
import ProductSpecificationsPanel from "@/components/ProductSpecificationsPanel";
import ProductCertificationsPanel from "@/components/ProductCertificationsPanel";
import ProductReviews from "@/components/ProductReviews";
import RelatedProducts from "@/components/RelatedProducts";

// Stock, reviews and price tiers change often; always render fresh data.
export const dynamic = "force-dynamic";

// The shared sections use the display font; on Ecoware match its sans headings.
const ECOWARE_SECTION_FONT_STYLE = {
  "--font-display": "var(--font-inter), system-ui, sans-serif"
};

/* =========================================================
   HELPERS
========================================================= */

function formatPrice(amount) {
  const value = Number(amount);

  if (!Number.isFinite(value)) {
    return "$0.00";
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(value);
}

function getImageUrl(image) {
  if (!image) return "";

  if (typeof image === "string") {
    return image;
  }

  return (
    image.url ||
    image.image_url ||
    image.src ||
    image.public_url ||
    ""
  );
}

/*
 * Free samples are offered for the tableware range only; the sample request
 * API enforces the same rule.
 */
function isSampleEligible(product) {
  return (
    product?.categoryId === "tableware" ||
    product?.category === "tableware"
  );
}

function pickRelatedProducts(product, products) {
  const others = (products || []).filter(
    (item) => item && item.id !== product.id
  );

  const sameCategory = others.filter(
    (item) => item.categoryId && item.categoryId === product.categoryId
  );

  const rest = others.filter((item) => !sameCategory.includes(item));

  return [...sameCategory, ...rest].slice(0, 4);
}

/*
 * Same Supabase queries as the Shakti Foods product page. Any failure only
 * hides the affected section; the product page itself still renders.
 */
async function loadProductDetails(product) {
  const empty = {
    specifications: null,
    certifications: [],
    priceTiers: [],
    reviews: [],
    relatedProducts: []
  };

  const relatedPromise = getStorefrontProducts(PUBLIC_STOREFRONTS.ECOWARE)
    .then((products) => pickRelatedProducts(product, products))
    .catch((error) => {
      console.error("Unable to load related Ecoware products:", error);
      return [];
    });

  let supabase;

  try {
    supabase = createSupabaseAdmin();
  } catch (error) {
    console.error("Unable to load Ecoware product details:", error);

    return {
      ...empty,
      relatedProducts: await relatedPromise
    };
  }

  const [
    specificationsResult,
    certificationsResult,
    priceTiersResult,
    reviewsResult,
    relatedProducts
  ] = await Promise.all([
    supabase
      .from("product_specifications")
      .select("*")
      .eq("product_id", product.id)
      .maybeSingle(),

    supabase
      .from("product_certifications")
      .select(`
        id,
        certificate_number,
        issued_at,
        expires_at,
        document_url,
        verification_status,
        certification:certifications (
          id,
          code,
          name,
          issuing_organization,
          description,
          logo_url,
          verification_url
        )
      `)
      .eq("product_id", product.id)
      .order("created_at", { ascending: true }),

    supabase
      .from("product_price_tiers")
      .select(`
        id,
        min_quantity,
        max_quantity,
        unit_price_cents,
        tier_name,
        sort_order
      `)
      .eq("product_id", product.id)
      .eq("is_active", true)
      .order("min_quantity", { ascending: true }),

    supabase
      .from("product_reviews")
      .select(`
        id,
        customer_name,
        rating,
        review_title,
        review_text,
        verified_purchase,
        created_at
      `)
      .eq("product_id", product.id)
      .eq("status", "approved")
      .order("created_at", { ascending: false }),

    relatedPromise
  ]);

  const results = {
    specifications: specificationsResult,
    certifications: certificationsResult,
    "price tiers": priceTiersResult,
    reviews: reviewsResult
  };

  for (const [label, result] of Object.entries(results)) {
    if (result?.error) {
      console.error(`Unable to load Ecoware product ${label}:`, result.error);
    }
  }

  return {
    specifications: specificationsResult?.data || null,
    certifications: certificationsResult?.data || [],
    priceTiers: priceTiersResult?.data || [],
    reviews: reviewsResult?.data || [],
    relatedProducts: relatedProducts || []
  };
}

/* =========================================================
   ICONS
========================================================= */

function LeafIcon({ className = "h-7 w-7" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M20.5 3.5C13 3.5 6.4 6.7 4.2 12.4c-1.2 3.1-.4 5.8.1 7.1" />
      <path d="M4.4 18.7C8 13.4 12.4 9.6 18.8 6.2" />
      <path d="M20.5 3.5c.3 7.1-2.6 12-7.5 13.2-3.1.8-5.8-.2-7.3-1.2" />
    </svg>
  );
}

function SugarcaneIcon({ className = "h-7 w-7" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M8 21V7" />
      <path d="M12 21V3" />
      <path d="M16 21V8" />
      <path d="M8 10c-2-1-3-2.5-3-4.5 2.5 0 4.1 1 5 3" />
      <path d="M12 7c2-2 3.7-2.7 5.5-2.4-.2 2.3-1.4 3.9-3.5 4.8" />
      <path d="M16 12c1.8-1.5 3.3-2 4.6-1.6-.2 2-1.2 3.3-3.1 4" />
    </svg>
  );
}

function MicrowaveIcon({ className = "h-7 w-7" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <rect x="6" y="8" width="9" height="8" rx="1" />
      <path d="M18 9h.01" />
      <path d="M18 12h.01" />
      <path d="M18 15h.01" />
    </svg>
  );
}

function ShieldIcon({ className = "h-7 w-7" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 3 19 6v5c0 4.8-2.8 8.2-7 10-4.2-1.8-7-5.2-7-10V6l7-3Z" />
      <path d="m9 12 2 2 4-5" />
    </svg>
  );
}

function BuildingIcon({ className = "h-7 w-7" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 21V4h11v17" />
      <path d="M16 9h3v12" />
      <path d="M8 8h2" />
      <path d="M8 12h2" />
      <path d="M8 16h2" />
      <path d="M13 8h.01" />
      <path d="M13 12h.01" />
      <path d="M13 16h.01" />
      <path d="M3 21h18" />
    </svg>
  );
}

const FEATURES = [
  { label: "Compostable", Icon: LeafIcon },
  { label: "Sugarcane Bagasse", Icon: SugarcaneIcon },
  { label: "Microwave Safe", Icon: MicrowaveIcon },
  { label: "Food Safe", Icon: ShieldIcon }
];

/* =========================================================
   METADATA
========================================================= */

/*
 * Google snippet: the product's own short description (admin "short
 * description", unique per product) plus price per pack and per piece.
 * Before, every product showed the same long "About this product" text.
 */
function productMetaDescription(product) {
  const lead = String(product.subtitle || "").trim();
  const usable = lead && !/available soon/i.test(lead) ? lead.replace(/\.?$/, ".") : "";
  const price = Number(product.unitPrice || 0);
  const count = piecesPerPack(product);
  const [, plural] = pieceName(product.title);
  const priceLine =
    price > 0 && count
      ? ` ${formatPrice(price)} for ${count} ${plural} (${formatPrice(price / count)} each).`
      : "";

  return `${usable || `${displayTitle(product.title)} from Simpli Ecoware.`}${priceLine} Made from sugarcane bagasse.`.trim();
}

export async function generateMetadata({ params }) {
  const resolvedParams = await Promise.resolve(params);
  const slug = String(resolvedParams.slug || "").trim();

  const product = await getStorefrontProductBySlug(
    slug,
    PUBLIC_STOREFRONTS.ECOWARE
  );

  if (!product) {
    return {
      title: "Product Not Found"
    };
  }

  return {
    title: product.title,
    description: productMetaDescription(product),
    alternates: { canonical: `/products/${product.slug || slug}` }
  };
}

/* =========================================================
   PAGE
========================================================= */

export default async function EcowareProductPage({ params }) {
  const resolvedParams = await Promise.resolve(params);
  const slug = String(resolvedParams.slug || "").trim();

  if (!slug) {
    notFound();
  }

  const product = await getStorefrontProductBySlug(
    slug,
    PUBLIC_STOREFRONTS.ECOWARE
  );

  if (!product) {
    notFound();
  }

  const availableQuantity = Math.max(
    Number(product.inventory?.stock_quantity || 0) -
      Number(product.inventory?.reserved_quantity || 0),
    0
  );

  // Sold Out in admin (product.soldOut) counts too, not just the stock count.
  const inStock = availableQuantity > 0 && product.soldOut !== true;
  // "Limited Stock" set in admin (still for sale; Sold Out wins).
  const limitedStock = inStock && product.limitedStock === true;
  const price = Number(product.unitPrice || 0);

  const {
    specifications,
    certifications,
    priceTiers,
    reviews,
    relatedProducts
  } = await loadProductDetails(product);

  const sampleEligible = isSampleEligible(product);

  // The samples page picks this product when it opens.
  const sampleHref = `/sample-requests?product=${encodeURIComponent(
    product.slug || product.id || ""
  )}`;

  // Only verified certifications are shown to shoppers; with none, the
  // certifications box is left out instead of saying "none published".
  const hasVerifiedCertifications = (certifications || []).some(
    (item) => item?.verification_status === "verified"
  );

  const title = displayTitle(product.title);
  const packCount = piecesPerPack(product);
  const unit = pieceName(product.title);

  const category =
    product.category_name ||
    (product.categoryId === "tableware" || product.category === "tableware"
      ? "Eco-Friendly Tableware"
      : product.category) ||
    "Eco-Friendly Tableware";

  const galleryImages = [];

  if (product.image) {
    galleryImages.push(product.image);
  }

  if (Array.isArray(product.images)) {
    product.images.forEach((image) => {
      const url = getImageUrl(image);

      if (url && !galleryImages.includes(url)) {
        galleryImages.push(url);
      }
    });
  }

  const primaryImage = galleryImages[0] || "";

  // Price, stock, pack size, shipping and reviews for Google (schema.org).
  const productJsonLd = ecowareProductJsonLd({
    product,
    description: productMetaDescription(product),
    category,
    images: galleryImages,
    packCount,
    inStock,
    limitedStock,
    reviews
  });

  return (
    <main className="min-h-screen bg-[#f9f5ec] text-black">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdText(productJsonLd) }}
      />

      {/* =====================================================
          PRODUCT HERO
          Same width as the header bar (920 px). The header floats
          over the page: 70 px tall on desktop, 74 px on phones.
      ===================================================== */}

      <section className="px-4 pb-10 pt-[84px] lg:px-8 lg:pb-16 lg:pt-[88px]">
        <div className="mx-auto max-w-[920px]">
          {/* Breadcrumb (desktop) */}
          <nav aria-label="Breadcrumb" className="mb-5 hidden items-center gap-2 text-xs text-black/55 lg:flex">
            <Link href="/" className="transition hover:text-black">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/products" className="transition hover:text-black">
              Products
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate text-black/80">{product.title}</span>
          </nav>

          <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
            {/* Image: every product photo is a 4:5 poster (1080 × 1350), so
                the frame is always the same shape and fully filled.
                Edge to edge on phones. */}
            <div className="-mx-4 min-w-0 lg:mx-0">
              {primaryImage ? (
                <img
                  src={primaryImage}
                  alt={product.title}
                  width={1080}
                  height={1350}
                  className="block aspect-[4/5] h-auto w-full bg-[#efe9dc] object-contain lg:rounded-[22px] lg:shadow-[0_10px_30px_rgba(38,24,18,0.10)]"
                />
              ) : (
                <div className="flex aspect-[4/5] items-center justify-center bg-[#efe9dc] text-sm font-semibold text-black/40 lg:rounded-[22px]">
                  Product image unavailable
                </div>
              )}

              {galleryImages.length > 1 ? (
                <div className="mt-3 hidden gap-3 overflow-x-auto pb-1 lg:flex">
                  {galleryImages.map((image, index) => (
                    <img
                      key={`${image}-${index}`}
                      src={image}
                      alt={`${product.title} ${index + 1}`}
                      className={`h-[78px] w-[78px] shrink-0 rounded-xl border bg-white object-contain p-1 ${
                        index === 0 ? "border-[#1f4d2b]" : "border-black/10"
                      }`}
                    />
                  ))}
                </div>
              ) : null}
            </div>

            {/* Product information */}
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#4d7c2f]">
                Simpli Ecoware
              </p>

              <div className="mt-2 flex items-start justify-between gap-4">
                <h1 className="font-display text-[30px] font-bold leading-[1.08] tracking-[-0.01em] text-[#1f4d2b] sm:text-[36px] lg:text-[44px]">
                  {title}
                </h1>

                {/* Stock (phones; desktop shows it with the price) */}
                <span
                  className={`mt-2 inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold lg:hidden ${
                    limitedStock ? "text-[#9a5b00]" : inStock ? "text-black" : "text-black/55"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      limitedStock ? "bg-[#e8a317]" : inStock ? "bg-[#4c9a2a]" : "bg-black/30"
                    }`}
                    aria-hidden="true"
                  />
                  {limitedStock ? "Limited stock" : inStock ? "In stock" : "Sold out"}
                </span>
              </div>

              <p className="mt-2 hidden text-[15px] text-black/55 lg:block">{category}</p>

              {/* Features: 2 × 2 on phones, one row on desktop. No divider lines. */}
              <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 lg:mt-6 lg:grid-cols-4 lg:gap-x-2">
                {FEATURES.map(({ label, Icon }) => (
                  <li
                    key={label}
                    className="flex items-center gap-3 py-1 lg:flex-col lg:gap-2 lg:py-0 lg:text-center"
                  >
                    <span className="shrink-0 text-[#1f4d2b]">
                      <Icon className="h-7 w-7 lg:h-8 lg:w-8" />
                    </span>
                    <span className="text-[13px] font-semibold leading-tight">{label}</span>
                  </li>
                ))}
              </ul>

              <EcowareBuyBox
                product={{
                  id: product.id || product.product_id,
                  slug: product.slug,
                  name: product.name || product.title,
                  title: product.title || product.name,
                  image: product.image,
                  unitPrice: price,
                  storefront: "ecoware"
                }}
                availableStock={inStock ? availableQuantity : 0}
                limitedStock={limitedStock}
                packCount={packCount}
                unit={unit}
              />

              <EcowareShippingInfo />

              <EcowareVolumePricing priceTiers={priceTiers} regularUnitPrice={price} />

              {/* Sample + wholesale */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Link
                  href={sampleEligible ? sampleHref : "#samples"}
                  className="group flex items-center gap-2 whitespace-nowrap rounded-[14px] border border-[#d8e2c4] bg-[#eef3e2] px-3 py-3 text-[12px] font-bold transition hover:shadow-md min-[400px]:text-[13px] sm:gap-2.5 sm:px-4 sm:text-sm"
                >
                  <LeafIcon className="h-4 w-4 shrink-0 text-[#4d7c2f] sm:h-5 sm:w-5" />
                  <span className="min-w-0 flex-1">Request a Sample</span>
                  <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
                    →
                  </span>
                </Link>

                <Link
                  href="/wholesale/quote"
                  className="group flex items-center gap-2 whitespace-nowrap rounded-[14px] border border-[#efd8bb] bg-[#fcefe0] px-3 py-3 text-[12px] font-bold transition hover:shadow-md min-[400px]:text-[13px] sm:gap-2.5 sm:px-4 sm:text-sm"
                >
                  <BuildingIcon className="h-4 w-4 shrink-0 text-[#b7792b] sm:h-5 sm:w-5" />
                  <span className="min-w-0 flex-1">Wholesale Pricing</span>
                  <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
                    →
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================
          PRODUCT DETAILS
      ===================================================== */}

      {(product.description || product.short_description) && (
        <section className="border-t border-black/10 bg-[#faf8f2]">
          <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
            <div className="grid gap-7 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-20">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.26em] text-black/40">
                  Product Details
                </p>

                <h2 className="mt-3 text-[28px] font-black tracking-[-0.035em] sm:text-[32px]">
                  About this product
                </h2>

                <div className="mt-4 h-[3px] w-10 rounded-full bg-[#4d7c2f]" />
              </div>

              <div className="max-w-[800px]">
                <div className="whitespace-pre-line text-[15px] leading-7 text-black/60 sm:text-base sm:leading-8">
                  {product.description ||
                    product.short_description}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================
          SPECIFICATIONS, CERTIFICATIONS, SAMPLES, REVIEWS,
          RELATED PRODUCTS (sections shared with Shakti Foods)
      ===================================================== */}

      <section
        className="border-t border-black/10 bg-[#f4f1e8]"
        style={ECOWARE_SECTION_FONT_STYLE}
      >
        <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
          {specifications ? (
            <ProductSpecificationsPanel
              specifications={specifications}
            />
          ) : null}

          {/* Samples: a short card that links to the samples page (the full
              form lives there), plus certifications when there are verified
              ones. */}
          <div
            className={`grid items-start gap-6 ${
              hasVerifiedCertifications
                ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)]"
                : ""
            }`}
          >
            <div id="samples" className="min-w-0 scroll-mt-24">
              {sampleEligible ? (
                <div className="flex flex-col gap-5 rounded-[2rem] bg-white p-6 shadow-soft ring-1 ring-black/5 sm:flex-row sm:items-center sm:justify-between md:p-8">
                  <div className="flex items-start gap-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#eef3e2] text-[#4d7c2f]">
                      <LeafIcon className="h-6 w-6" />
                    </span>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[.18em] text-[#4d7c2f]">
                        Free samples
                      </p>
                      <h2 className="mt-1 text-2xl font-black tracking-[-0.03em]">
                        Try it before you order in bulk
                      </h2>
                      <p className="mt-2 max-w-xl text-sm leading-6 text-black/60">
                        We&apos;ll send your business a free sample of the{" "}
                        {title} so you can check its size, strength and
                        quality first.
                      </p>
                    </div>
                  </div>

                  <Link
                    href={sampleHref}
                    className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-full bg-[#1f4d2b] px-6 text-sm font-black text-white transition hover:bg-[#173a20]"
                  >
                    Request a free sample
                    <span aria-hidden="true" className="ml-2">
                      →
                    </span>
                  </Link>
                </div>
              ) : (
                <div className="rounded-[2rem] bg-white p-6 shadow-soft">
                  <p className="text-xs font-bold uppercase tracking-[.18em] text-black/50">
                    Samples
                  </p>

                  <h2 className="mt-2 text-2xl font-black tracking-[-0.03em]">
                    Samples aren&apos;t offered for this product
                  </h2>

                  <p className="mt-3 text-sm leading-6 text-black/60">
                    Free samples are available for our tableware range.
                  </p>

                  <Link
                    href="/sample-requests"
                    className="mt-5 inline-flex min-h-[48px] items-center justify-center rounded-full bg-black px-6 text-sm font-black text-white transition hover:bg-black/80"
                  >
                    See sample-eligible products
                  </Link>
                </div>
              )}
            </div>

            {hasVerifiedCertifications ? (
              <ProductCertificationsPanel certifications={certifications} />
            ) : null}
          </div>

          <ProductReviews
            productId={product.id}
            productName={product.title}
            reviews={reviews}
            collapseForm
          />

          <RelatedProducts
            products={relatedProducts.map((item) => ({
              ...item,
              // Same short name and pack line as the other product cards;
              // the pack line replaces the "50 pieces per pack" badge.
              name: displayTitle(item.title || item.name),
              detail: packSummary(item, item.unitPrice),
              badge: packSummary(item, item.unitPrice) ? null : item.badge
            }))}
            basePath=""
          />
        </div>
      </section>

      {/* =====================================================
          BOTTOM ECO CTA
      ===================================================== */}

      <section
        className="
          relative
          overflow-hidden
          bg-[#173a18]
          bg-[linear-gradient(90deg,rgba(15,48,17,0.97),rgba(28,77,27,0.82))]
          bg-cover
          bg-center
        "
      >
        <div className="mx-auto max-w-[1440px] px-4 py-12 text-white sm:px-8 sm:py-16 lg:px-12 lg:py-20">
          <p className="text-[11px] font-black uppercase tracking-[0.3em] text-white/75">
            Built for everyday meals
          </p>

          <h2 className="mt-3 max-w-2xl text-[36px] font-black leading-none tracking-[-0.04em] sm:text-[48px]">
            Better for the planet.
          </h2>

          <p className="mt-4 max-w-xl text-sm leading-7 text-white/75 sm:text-base">
            Plant-based food-service products designed for everyday meals,
            restaurants, catering and commercial use.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/products"
              className="inline-flex min-h-[52px] items-center justify-center rounded-full bg-white px-7 text-sm font-black text-black transition hover:bg-white/90"
            >
              Shop All Products
              <span className="ml-2">→</span>
            </Link>

            <Link
              href="/wholesale/quote"
              className="inline-flex min-h-[52px] items-center justify-center rounded-full border border-white/70 px-7 text-sm font-black text-white transition hover:bg-white hover:text-black"
            >
              Request Wholesale Pricing
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}