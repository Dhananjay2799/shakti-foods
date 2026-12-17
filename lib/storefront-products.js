import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { products as legacyProducts } from "@/lib/data";

export const PUBLIC_STOREFRONTS = {
  SHAKTI: "shakti_foods",
  ECOWARE: "ecoware"
};

const PRODUCT_IMAGE_BUCKET = "product-images";
const PLACEHOLDER_IMAGE = "/images/product-placeholder.png";

const ECOWARE_LOCAL_IMAGES = {
  bowl: "/images/ecoware/products/bowl.jpg",
  box: "/images/ecoware/products/box.jpg",
  "plate-3cp": "/images/ecoware/products/plate-3cp.jpg",
  "tray-5cp": "/images/ecoware/products/tray-5cp.jpg",
  "plate-9": "/images/ecoware/products/plate-9.jpg",
  "plate-12": "/images/ecoware/products/plate-12.jpg"
};

function normalizeStorefront(
  storefront = PUBLIC_STOREFRONTS.SHAKTI
) {
  const value = String(storefront || "").trim();

  if (
    value === PUBLIC_STOREFRONTS.SHAKTI ||
    value === PUBLIC_STOREFRONTS.ECOWARE
  ) {
    return value;
  }

  throw new Error(`Unsupported storefront: ${value}`);
}

function createLegacyMap() {
  return new Map(
    legacyProducts.map((product) => [product.id, product])
  );
}

function getPublicImageUrl(supabase, image, fallbackImage) {
  if (!image) {
    return fallbackImage || PLACEHOLDER_IMAGE;
  }

  if (image.storage_path) {
    const bucket =
      image.storage_bucket || PRODUCT_IMAGE_BUCKET;

    const { data } = supabase.storage
      .from(bucket)
      .getPublicUrl(image.storage_path);

    if (data?.publicUrl) {
      return data.publicUrl;
    }
  }

  if (image.public_url) {
    return image.public_url;
  }

  if (image.url) {
    return image.url;
  }

  return fallbackImage || PLACEHOLDER_IMAGE;
}

function buildProductImages({
  supabase,
  images,
  fallbackImage,
  productName
}) {
  const resolvedImages = (images || []).map((image) => ({
    id: image.id,
    url: getPublicImageUrl(supabase, image, fallbackImage),
    altText:
      image.alt_text || productName || "Product image",
    isPrimary: Boolean(image.is_primary),
    sortOrder: Number(image.sort_order || 0)
  }));

  const uniqueUrls = new Set();

  const uniqueImages = resolvedImages.filter((image) => {
    if (!image.url || uniqueUrls.has(image.url)) {
      return false;
    }

    uniqueUrls.add(image.url);
    return true;
  });

  if (fallbackImage && !uniqueUrls.has(fallbackImage)) {
    uniqueImages.push({
      id: "legacy-fallback",
      url: fallbackImage,
      altText: productName || "Product image",
      isPrimary: uniqueImages.length === 0,
      sortOrder: 9999
    });
  }

  return uniqueImages.sort((first, second) => {
    if (first.isPrimary !== second.isPrimary) {
      return first.isPrimary ? -1 : 1;
    }

    return first.sortOrder - second.sortOrder;
  });
}

function getCompareAtPrice(product) {
  /*
   * New schema:
   * compare_at_price is stored in dollars.
   */
  const dollarValue = Number(
    product.compare_at_price || 0
  );

  if (
    Number.isFinite(dollarValue) &&
    dollarValue > 0
  ) {
    return dollarValue;
  }

  /*
   * Compatibility with the previous
   * cents-based field, if it still exists.
   */
  const centsValue = Number(
    product.compare_at_price_cents || 0
  );

  if (
    Number.isFinite(centsValue) &&
    centsValue > 0
  ) {
    return centsValue / 100;
  }

  return null;
}

function mapDatabaseProduct({
  product,
  inventory,
  category,
  image,
  fallbackProduct,
  supabase
}) {
  const priceCents = Number(product.price_cents || 0);

  const stockQuantity = Number(
    inventory?.stock_quantity || 0
  );

  const reservedQuantity = Number(
    inventory?.reserved_quantity || 0
  );

  const availableStock = Math.max(
    stockQuantity - reservedQuantity,
    0
  );

  const imageUrl = getPublicImageUrl(
    supabase,
    image,
    fallbackProduct?.image
  );

  const featured = Boolean(
    product.featured ?? product.is_featured ?? false
  );

  const bestSeller = Boolean(
    product.best_seller ?? false
  );

  const newArrival = Boolean(
    product.new_arrival ?? false
  );

  const displayOrder = Number(
    product.display_order ?? 999
  );

  const compareAtPrice = getCompareAtPrice(product);

  const wholesaleAvailable = Boolean(
    product.wholesale_available ??
      product.allow_wholesale ??
      fallbackProduct?.wholesale ??
      true
  );

  const productStatus = product.status || "draft";

  const productIsActive = product.is_active !== false;

  const inventoryIsActive = inventory?.is_active !== false;

  // Sold Out = marked Sold Out in admin, or no stock left.
  const inStock = inventoryIsActive && availableStock > 0;

  // "Limited Stock" label (admin: Stock status on the store). Still for
  // sale; Sold Out always wins over it.
  const limitedStock = inStock && inventory?.limited_stock === true;

  return {
    id: product.product_id,
    productId: product.product_id,
    slug: product.slug || product.product_id,
    sku: product.sku || null,

    name:
      product.title ||
      inventory?.product_name ||
      "Untitled Product",

    title:
      product.title ||
      inventory?.product_name ||
      "Untitled Product",

    category:
      category?.name ||
      product.category ||
      "Uncategorized",

    categoryId: product.category || "uncategorized",

    categorySlug: category?.slug || null,

    subcategory: product.subcategory || null,

    image: imageUrl,

    subtitle:
      product.short_description ||
      fallbackProduct?.subtitle ||
      "Product details will be available soon.",

    shortDescription:
      product.description ||
      product.short_description ||
      fallbackProduct?.shortDescription ||
      "",

    description:
      product.description ||
      fallbackProduct?.shortDescription ||
      "",

    badge:
      product.weight_label ||
      product.pack_size ||
      fallbackProduct?.badge ||
      "Product",

    packSize:
      product.pack_size ||
      fallbackProduct?.packSize ||
      "",

    weightLabel: product.weight_label || null,

    unitLabel: product.unit_label || null,

    unitPrice:
      priceCents > 0 ? priceCents / 100 : null,

    price: priceCents > 0 ? priceCents / 100 : null,

    compareAtPrice,
    compare_at_price: compareAtPrice,

    currency: product.currency || "USD",

    canCheckout:
      productStatus === "active" &&
      productIsActive &&
      inventoryIsActive &&
      availableStock > 0 &&
      priceCents > 0,

    wholesale: wholesaleAvailable,
    wholesaleAvailable,
    wholesale_available: wholesaleAvailable,

    featured,
    isFeatured: featured,
    is_featured: featured,

    bestSeller,
    best_seller: bestSeller,
    isBestSeller: bestSeller,

    newArrival,
    new_arrival: newArrival,
    isNewArrival: newArrival,

    displayOrder,
    display_order: displayOrder,

    taxable: Boolean(product.taxable),

    requiresShipping: Boolean(product.requires_shipping),

    status: productStatus,

    createdAt: product.created_at || null,

    created_at: product.created_at || null,

    updatedAt: product.updated_at || null,

    updated_at: product.updated_at || null,

    bestFor: fallbackProduct?.bestFor || "",

    features: fallbackProduct?.features || [],

    seo: {
      title:
        product.seo_title ||
        fallbackProduct?.seo?.title ||
        product.title,

      description:
        product.seo_description ||
        fallbackProduct?.seo?.description ||
        product.short_description ||
        "",

      keywords: fallbackProduct?.seo?.keywords || []
    },

    inventory: {
      stock_quantity: stockQuantity,
      reserved_quantity: reservedQuantity,
      available_quantity: availableStock,
      low_stock_threshold: Number(
        inventory?.low_stock_threshold || 0
      ),
      is_active: inventoryIsActive,
      limited_stock: limitedStock
    },

    stockQuantity,
    stock_quantity: stockQuantity,
    reservedQuantity,
    reserved_quantity: reservedQuantity,
    availableQuantity: availableStock,
    inventoryQuantity: availableStock,
    inStock,
    soldOut: !inStock,
    limitedStock
  };
}

async function loadStorefrontData(
  storefront = PUBLIC_STOREFRONTS.SHAKTI
) {
  const storefrontId = normalizeStorefront(storefront);
  const supabase = createSupabaseAdmin();

  /*
   * Load products first because product_images
   * does not need its own storefront column.
   * We scope images using the storefront's
   * product IDs instead.
   */
  const { data: products, error: productsError } =
    await supabase
      .from("products")
      .select("*")
      .eq("storefront", storefrontId)
      .is("deleted_at", null)
      .eq("status", "active")
      .eq("is_active", true)
      .order("featured", { ascending: false })
      .order("display_order", { ascending: true })
      .order("best_seller", { ascending: false })
      .order("new_arrival", { ascending: false })
      .order("created_at", { ascending: false });

  if (productsError) {
    console.error(
      "Unable to load storefront products:",
      productsError
    );

    throw new Error(
      productsError.message ||
        "Unable to load storefront products."
    );
  }

  const productList = products || [];

  const productIds = productList
    .map((product) => product.product_id)
    .filter(Boolean);

  const [
    inventoryResult,
    categoriesResult,
    imagesResult
  ] = await Promise.all([
    supabase
      .from("inventory")
      .select(`
        product_id,
        product_name,
        stock_quantity,
        reserved_quantity,
        low_stock_threshold,
        is_active,
        limited_stock,
        storefront
      `)
      .eq("storefront", storefrontId),

    supabase
      .from("product_categories")
      .select(`
        id,
        category_id,
        name,
        slug,
        description,
        sort_order,
        is_active,
        storefront
      `)
      .eq("storefront", storefrontId)
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),

    productIds.length > 0
      ? supabase
          .from("product_images")
          .select("*")
          .in("product_id", productIds)
          .eq("is_active", true)
          .order("is_primary", { ascending: false })
          .order("sort_order", { ascending: true })
      : Promise.resolve({ data: [], error: null })
  ]);

  if (inventoryResult.error) {
    console.error(
      "Unable to load storefront inventory:",
      inventoryResult.error
    );
  }

  if (categoriesResult.error) {
    console.error(
      "Unable to load storefront categories:",
      categoriesResult.error
    );
  }

  if (imagesResult.error) {
    console.error(
      "Unable to load storefront images:",
      imagesResult.error
    );
  }

  return {
    supabase,
    storefront: storefrontId,
    products: productList,
    inventory: inventoryResult.data || [],
    images: imagesResult.data || [],
    categories: categoriesResult.data || []
  };
}

export async function getStorefrontProducts(
  storefront = PUBLIC_STOREFRONTS.SHAKTI
) {
  const storefrontId = normalizeStorefront(storefront);
  const {
    supabase,
    products,
    inventory,
    images,
    categories
  } = await loadStorefrontData(storefront);

  const legacyById = createLegacyMap();

  const inventoryByProductId = new Map(
    inventory.map((item) => [item.product_id, item])
  );

  const categoryById = new Map(
    categories.map((category) => [
      category.category_id,
      category
    ])
  );

  const imagesByProductId = new Map();

  for (const image of images) {
    const existingImages =
      imagesByProductId.get(image.product_id) || [];

    existingImages.push(image);

    imagesByProductId.set(
      image.product_id,
      existingImages
    );
  }

  return products.map((product) => {
    const productId = product.product_id;

    const fallbackProduct =
      legacyById.get(productId) || null;

    const databaseImages =
      imagesByProductId.get(productId) || [];

    const localEcowareImage =
      product.storefront === PUBLIC_STOREFRONTS.ECOWARE
        ? ECOWARE_LOCAL_IMAGES[productId] || null
        : null;

    const fallbackImage =
      localEcowareImage ||
      fallbackProduct?.image ||
      PLACEHOLDER_IMAGE;

    const productImages = buildProductImages({
      supabase,
      images: databaseImages,
      fallbackImage,
      productName: product.title
    });

    const mappedProduct = mapDatabaseProduct({
      product,
      inventory:
        inventoryByProductId.get(productId) || null,
      category:
        categoryById.get(product.category) || null,
      image: databaseImages[0] || null,
      fallbackProduct: {
        ...(fallbackProduct || {}),
        image: fallbackImage
      },
      supabase
    });

    // The active wholesale bag kept its original internal product ID
    // (rice-50) so existing orders, reservations and inventory transactions
    // remain connected. Older deployments/databases may still have the
    // former 50 lb label or slug; always expose the current 55 lb product
    // publicly without changing price or inventory values.
    const correctedProduct =
      storefrontId === PUBLIC_STOREFRONTS.SHAKTI &&
      productId === "rice-50"
        ? (() => {
            const to55 = (value) =>
              typeof value === "string"
                ? value.replace(/50\s*lb/gi, "55 lb")
                : value;

            return {
              ...mappedProduct,
              slug: "shakti-premium-basmati-rice-55lb",
              name: to55(mappedProduct.name),
              title: to55(mappedProduct.title),
              badge: "55 lb",
              packSize: to55(mappedProduct.packSize),
              weightLabel: "55 lb",
              subtitle: to55(mappedProduct.subtitle),
              shortDescription: to55(mappedProduct.shortDescription),
              description: to55(mappedProduct.description),
              seo: {
                ...mappedProduct.seo,
                title: to55(mappedProduct.seo?.title),
                description: to55(mappedProduct.seo?.description)
              }
            };
          })()
        : mappedProduct;

    return {
      ...correctedProduct,
      image:
        productImages[0]?.url || correctedProduct.image,
      images: productImages
    };
  });
}

export async function getStorefrontProductBySlug(
  slug,
  storefront = PUBLIC_STOREFRONTS.SHAKTI
) {
  const requestedValue =
    String(slug || "")
      .trim()
      .toLowerCase();

  if (!requestedValue) {
    return null;
  }

  const products =
    await getStorefrontProducts(
      storefront
    );

  return (
    products.find((product) => {
      const productSlug =
        String(
          product.slug || ""
        )
          .trim()
          .toLowerCase();

      const productId =
        String(
          product.id ||
          product.product_id ||
          ""
        )
          .trim()
          .toLowerCase();

      return (
        productSlug ===
          requestedValue ||
        productId ===
          requestedValue
      );
    }) || null
  );
}

export async function getStorefrontCategories(
  storefront = PUBLIC_STOREFRONTS.SHAKTI
) {
  const storefrontId = normalizeStorefront(storefront);
  const supabase = createSupabaseAdmin();

  const { data, error } = await supabase
    .from("product_categories")
    .select(`
      id,
      category_id,
      name,
      slug,
      description,
      sort_order,
      storefront
    `)
    .eq("storefront", storefrontId)
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    console.error("Unable to load categories:", error);
    return [];
  }

  return data || [];
}
/**
 * Products a wholesale buyer can pick in the inquiry form: every active
 * product of the store, as { id, name }. (The old per-product "wholesale"
 * flag only exists in the built-in fallback data, not in the database, so
 * it is not used here.) Never throws; the form works without the dropdown
 * if this fails.
 */
export async function getWholesaleProductOptions(storefront) {
  try {
    const products = await getStorefrontProducts(storefront);

    return products
      .filter((product) => product?.id)
      .map((product) => ({
        id: product.id,
        name: product.name
      }));
  } catch (error) {
    console.error("Unable to load wholesale products:", {
      storefront,
      message: error?.message || String(error)
    });

    return [];
  }
}
