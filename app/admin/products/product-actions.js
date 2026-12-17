"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { normalizeProductEditTab } from "@/lib/admin-product-tabs";
import { createClient } from "@/lib/supabase/server";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import {
  getAdminStorefront,
  getAdminStorefrontById
} from "@/lib/admin-storefronts";
import {
  PRODUCT_IMAGE_BUCKET,
  PRODUCT_OWNED_TABLES,
  describeBlocker,
  getProductDeleteBlockers
} from "@/lib/admin-product-delete";

const ALLOWED_STATUSES = Object.freeze([
  "draft",
  "active",
  "archived"
]);


async function requireAdmin() {
  const authClient = await createClient();

  const {
    data: { user },
    error
  } = await authClient.auth.getUser();

  if (error || !user) {
    redirect("/admin/login");
  }

  return user;
}

function requiredText(formData, fieldName) {
  return String(
    formData.get(fieldName) || ""
  ).trim();
}

function optionalText(formData, fieldName) {
  const value = String(
    formData.get(fieldName) || ""
  ).trim();

  return value || null;
}

function checkboxValue(formData, fieldName) {
  return formData.get(fieldName) === "on";
}

function normalizeIdentifier(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeStatus(value) {
  const status = String(value || "draft")
    .trim()
    .toLowerCase();

  if (!ALLOWED_STATUSES.includes(status)) {
    throw new Error(
      "Invalid product status."
    );
  }

  return status;
}

function parseMoneyToCents(
  formData,
  fieldName,
  {
    required = false
  } = {}
) {
  const rawValue = String(
    formData.get(fieldName) || ""
  ).trim();

  if (!rawValue) {
    if (required) {
      throw new Error(
        `${fieldName} is required.`
      );
    }

    return null;
  }

  const amount = Number(rawValue);

  if (
    !Number.isFinite(amount) ||
    amount < 0
  ) {
    throw new Error(
      `${fieldName} must be a valid non-negative amount.`
    );
  }

  return Math.round(amount * 100);
}

function parseOptionalMoney(formData, fieldName) {
  const rawValue = String(
    formData.get(fieldName) || ""
  ).trim();

  if (!rawValue) {
    return null;
  }

  const amount = Number(rawValue);

  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error(
      `${fieldName} must be a valid non-negative amount.`
    );
  }

  return Number(amount.toFixed(2));
}

function parseNonNegativeInteger(
  formData,
  fieldName,
  fallback = 0
) {
  const rawValue = String(
    formData.get(fieldName) || ""
  ).trim();

  if (!rawValue) {
    return fallback;
  }

  const value = Number.parseInt(
    rawValue,
    10
  );

  if (
    !Number.isFinite(value) ||
    value < 0
  ) {
    throw new Error(
      `${fieldName} must be zero or greater.`
    );
  }

  return value;
}

function refreshProductPages({
  productId,
  slug
}) {
  // Every storefront page (homepage, catalog, product pages: price, stock,
  // Sold Out) shows the change right away.
  revalidatePath("/", "layout");
  // Every admin page, including /admin/<store>/products/… .
  revalidatePath("/admin", "layout");
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  revalidatePath("/admin/inventory");
  revalidatePath("/products");

  if (productId) {
    revalidatePath(
      `/admin/products/${productId}`
    );

    revalidatePath(
      `/admin/products/${productId}/edit`
    );

    revalidatePath(
      `/admin/products/${productId}/images`
    );

    revalidatePath(
      `/products/${productId}`
    );
  }

  if (slug && slug !== productId) {
    revalidatePath(
      `/products/${slug}`
    );
  }
}

async function getProduct({
  supabase,
  productId
}) {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("product_id", productId)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) {
    console.error(
      "Unable to load product:",
      error
    );

    throw new Error(
      error.message ||
        "Unable to load product."
    );
  }

  if (!data) {
    throw new Error(
      "Product was not found."
    );
  }

  return data;
}

/*
 * Store separation: the admin form says which store it was opened in
 * (hidden "storefrontSlug"). A product can only be changed from its own
 * store's admin, and every redirect goes back into that store.
 */
function readFormStore(formData) {
  const slug = String(
    formData.get("storefrontSlug") || ""
  ).trim();

  return slug ? getAdminStorefront(slug) : null;
}

function assertProductStore(product, formData) {
  const formStore = readFormStore(formData);

  if (formStore && product.storefront !== formStore.id) {
    const owner = getAdminStorefrontById(
      product.storefront
    );

    throw new Error(
      `This product belongs to ${owner?.name || "another store"}. Open it from that store's admin.`
    );
  }
}

function productAdminPath(product, productId, suffix = "") {
  const store = getAdminStorefrontById(
    product?.storefront
  );

  const id = encodeURIComponent(
    productId || product?.product_id || ""
  );

  return store
    ? `/admin/${store.slug}/products/${id}${suffix}`
    : `/admin/products/${id}${suffix}`;
}

/*
 * Archive / Restore from the product list send returnTo=list, so the admin
 * stays on the list instead of being taken to the product page.
 */
function productReturnPath(formData, product, productId, suffix) {
  if (String(formData.get("returnTo") || "") !== "list") {
    return productAdminPath(product, productId, suffix);
  }

  const store = getAdminStorefrontById(product?.storefront);
  const base = store ? `/admin/${store.slug}/products` : "/admin/products";

  return `${base}${suffix}`;
}

/*
 * archived_at is optional: if the column has not been added yet (see
 * supabase/migrations/…_admin_store_separation.sql) save without it.
 */
async function updateProductRow(supabase, productId, fields) {
  let { error } = await supabase
    .from("products")
    .update(fields)
    .eq("product_id", productId);

  if (
    error &&
    "archived_at" in fields &&
    /archived_at/.test(error.message || "")
  ) {
    const { archived_at: _ignored, ...rest } = fields;

    ({ error } = await supabase
      .from("products")
      .update(rest)
      .eq("product_id", productId));
  }

  return { error };
}

async function assertIdentifiersAvailable({
  supabase,
  productId,
  slug,
  sku,
  excludeProductId = null
}) {
  let productIdQuery = supabase
    .from("products")
    .select("product_id")
    .eq("product_id", productId)
    .is("deleted_at", null)
    .limit(1);

  if (excludeProductId) {
    productIdQuery =
      productIdQuery.neq(
        "product_id",
        excludeProductId
      );
  }

  const {
    data: productIdMatch,
    error: productIdError
  } = await productIdQuery.maybeSingle();

  if (productIdError) {
    throw new Error(
      productIdError.message ||
        "Unable to verify the product ID."
    );
  }

  if (productIdMatch) {
    throw new Error(
      "That product ID is already in use."
    );
  }

  let slugQuery = supabase
    .from("products")
    .select("product_id")
    .eq("slug", slug)
    .is("deleted_at", null)
    .limit(1);

  if (excludeProductId) {
    slugQuery = slugQuery.neq(
      "product_id",
      excludeProductId
    );
  }

  const {
    data: slugMatch,
    error: slugError
  } = await slugQuery.maybeSingle();

  if (slugError) {
    throw new Error(
      slugError.message ||
        "Unable to verify the product slug."
    );
  }

  if (slugMatch) {
    throw new Error(
      "That product URL slug is already in use."
    );
  }

  if (sku) {
    let skuQuery = supabase
      .from("products")
      .select("product_id")
      .eq("sku", sku)
      .is("deleted_at", null)
      .limit(1);

    if (excludeProductId) {
      skuQuery = skuQuery.neq(
        "product_id",
        excludeProductId
      );
    }

    const {
      data: skuMatch,
      error: skuError
    } = await skuQuery.maybeSingle();

    if (skuError) {
      throw new Error(
        skuError.message ||
          "Unable to verify the SKU."
      );
    }

    if (skuMatch) {
      throw new Error(
        "That SKU is already in use."
      );
    }
  }
}

function readProductForm(formData) {
  const title = requiredText(
    formData,
    "title"
  );

  const productId =
    normalizeIdentifier(
      requiredText(
        formData,
        "productId"
      ) || title
    );

  const slug =
    normalizeIdentifier(
      requiredText(
        formData,
        "slug"
      ) || productId
    );

  const skuValue = optionalText(
    formData,
    "sku"
  );

  const sku = skuValue
    ? skuValue.toUpperCase()
    : null;

  const status = normalizeStatus(
    requiredText(
      formData,
      "status"
    ) || "draft"
  );

  if (!title) {
    throw new Error(
      "Product title is required."
    );
  }

  if (!productId) {
    throw new Error(
      "Product ID is required."
    );
  }

  if (!slug) {
    throw new Error(
      "Product slug is required."
    );
  }

  const priceCents =
    parseMoneyToCents(
      formData,
      "price",
      {
        required: true
      }
    );

  const compareAtPrice =
    parseOptionalMoney(
      formData,
      "compareAtPrice"
    );

  const costCents =
    parseMoneyToCents(
      formData,
      "cost"
    );

  const sellingPrice = priceCents / 100;

  if (
    compareAtPrice !== null &&
    compareAtPrice < sellingPrice
  ) {
    throw new Error(
      "Compare-at price must be equal to or greater than the selling price."
    );
  }

  return {
    productId,
    slug,
    sku,
    status,

    productData: {
      product_id: productId,
      slug,
      sku,
      title,

      short_description:
        optionalText(
          formData,
          "shortDescription"
        ),

      description:
        optionalText(
          formData,
          "description"
        ),

      category:
        optionalText(
          formData,
          "category"
        ) || "uncategorized",

      subcategory:
        optionalText(
          formData,
          "subcategory"
        ),

      price_cents: priceCents,

      compare_at_price: compareAtPrice,

      cost_cents: costCents,

      currency:
        (
          optionalText(
            formData,
            "currency"
          ) || "USD"
        ).toUpperCase(),

      pack_size:
        optionalText(
          formData,
          "packSize"
        ),

      unit_label:
        optionalText(
          formData,
          "unitLabel"
        ),

      weight_label:
        optionalText(
          formData,
          "weightLabel"
        ),

      status,

      is_active:
        status === "active",

      featured:
        checkboxValue(
          formData,
          "featured"
        ),

      best_seller:
        checkboxValue(
          formData,
          "bestSeller"
        ),

      new_arrival:
        checkboxValue(
          formData,
          "newArrival"
        ),

      display_order:
        parseNonNegativeInteger(
          formData,
          "displayOrder",
          999
        ),

      taxable:
        checkboxValue(
          formData,
          "taxable"
        ),

      requires_shipping:
        checkboxValue(
          formData,
          "requiresShipping"
        ),

      seo_title:
        optionalText(
          formData,
          "seoTitle"
        ),

      seo_description:
        optionalText(
          formData,
          "seoDescription"
        )
    },

    inventoryData: {
      stock_quantity:
        parseNonNegativeInteger(
          formData,
          "initialStock",
          0
        ),

      low_stock_threshold:
        parseNonNegativeInteger(
          formData,
          "lowStockThreshold",
          5
        )
    }
  };
}

function readPriceTiers(formData) {
  const tiers = [];

  for (let index = 0; index < 3; index += 1) {
    const quantityRaw = String(
      formData.get(`tierQuantity_${index}`) || ""
    ).trim();

    const priceRaw = String(
      formData.get(`tierPrice_${index}`) || ""
    ).trim();

    const isActive =
      formData.get(`tierActive_${index}`) === "on";

    if (!quantityRaw && !priceRaw) {
      continue;
    }

    const minQuantity =
      Number.parseInt(quantityRaw, 10);

    if (
      !Number.isInteger(minQuantity) ||
      minQuantity <= 0
    ) {
      throw new Error(
        `Tier ${index + 1} quantity must be a positive whole number.`
      );
    }

    /*
     * Empty price means this tier should not exist.
     */
    if (!priceRaw) {
      continue;
    }

    const price = Number(priceRaw);

    if (
      !Number.isFinite(price) ||
      price <= 0
    ) {
      throw new Error(
        `Tier ${index + 1} price must be greater than zero.`
      );
    }

    tiers.push({
      min_quantity: minQuantity,
      unit_price_cents:
        Math.round(price * 100),

      tier_name:
        `${minQuantity}+ Unit Price`,

      sort_order:
        (index + 1) * 10,

      is_active: isActive
    });
  }

  /*
   * Prevent duplicate quantity breaks.
   */
  const quantities =
    tiers.map(
      (tier) => tier.min_quantity
    );

  if (
    new Set(quantities).size !==
    quantities.length
  ) {
    throw new Error(
      "Each quantity pricing tier must use a different minimum quantity."
    );
  }

  /*
   * Put tiers in quantity order.
   */
  tiers.sort(
    (a, b) =>
      a.min_quantity -
      b.min_quantity
  );

  /*
   * Automatically calculate max_quantity.
   *
   * Example:
   * 5  -> 9
   * 10 -> 24
   * 25 -> null
   */
  return tiers.map(
    (tier, index) => ({
      ...tier,

      max_quantity:
        tiers[index + 1]
          ? tiers[index + 1]
              .min_quantity - 1
          : null,

      sort_order:
        (index + 1) * 10
    })
  );
}

function parsePositiveInteger(
  formData,
  fieldName,
  fallback = 1
) {
  const rawValue = String(
    formData.get(fieldName) || ""
  ).trim();

  if (!rawValue) {
    return fallback;
  }

  const value = Number.parseInt(
    rawValue,
    10
  );

  if (
    !Number.isInteger(value) ||
    value < 1
  ) {
    throw new Error(
      `${fieldName} must be at least 1.`
    );
  }

  return value;
}

function readSubscriptionSettings(formData) {
  const isEnabled =
    checkboxValue(
      formData,
      "subscriptionEnabled"
    );

  const discountPercent =
    parseNonNegativeInteger(
      formData,
      "subscriptionDiscountPercent",
      10
    );

  if (discountPercent > 100) {
    throw new Error(
      "Subscription discount must be between 0 and 100 percent."
    );
  }

  const minimumQuantity =
    parsePositiveInteger(
      formData,
      "subscriptionMinimumQuantity",
      1
    );

  const frequencyDefinitions = [
    {
      field: "subscriptionFrequency2Weeks",
      interval_unit: "week",
      interval_count: 2,
      label: "Every 2 weeks",
      sort_order: 10
    },
    {
      field: "subscriptionFrequency4Weeks",
      interval_unit: "week",
      interval_count: 4,
      label: "Every 4 weeks",
      sort_order: 20
    },
    {
      field: "subscriptionFrequency8Weeks",
      interval_unit: "week",
      interval_count: 8,
      label: "Every 8 weeks",
      sort_order: 30
    }
  ];

  const frequencies =
    frequencyDefinitions
      .filter((frequency) =>
        checkboxValue(
          formData,
          frequency.field
        )
      )
      .map(
        ({
          field,
          ...frequency
        }) => frequency
      );

  if (
    isEnabled &&
    frequencies.length === 0
  ) {
    throw new Error(
      "Select at least one delivery frequency when Subscribe & Save is enabled."
    );
  }

  return {
    isEnabled,
    discountPercent,
    minimumQuantity,
    frequencies
  };
}

export async function createProduct(
  formData
) {
  const user = await requireAdmin();

    const {
      productId,
      slug,
      sku,
      productData,
      inventoryData
    } = readProductForm(formData);

  // New products belong to the store the admin is working in.
  const storefront = readFormStore(formData);

  if (!storefront) {
    throw new Error(
      "Open Add Product from a store's Products page so the product is saved to the right store."
    );
  }

    const supabase =
      createSupabaseAdmin();

  await assertIdentifiersAvailable({
    supabase,
    productId,
    slug,
    sku
  });

  const {
    data: createdProduct,
    error: productError
  } = await supabase
    .from("products")
    .insert({
      ...productData,
      storefront: storefront.id,
      created_by_user_id: user.id,
      created_by_email:
        user.email || null,
      updated_by_user_id: user.id,
      updated_by_email:
        user.email || null
    })
    .select(
      "product_id, slug, title, status"
    )
    .single();

  if (productError) {
    console.error(
      "Unable to create product:",
      productError
    );

    throw new Error(
      productError.message ||
        "Unable to create product."
    );
  }

  const {
    error: inventoryError
  } = await supabase
    .from("inventory")
    .insert({
      product_id: productId,
      product_name: productData.title,
      storefront: storefront.id,

      stock_quantity:
        inventoryData.stock_quantity,

      reserved_quantity: 0,

      low_stock_threshold:
        inventoryData.low_stock_threshold,

      is_active:
        productData.is_active
    });

  if (inventoryError) {
    console.error(
      "Unable to create inventory record:",
      inventoryError
    );

    const { error: rollbackError } =
      await supabase
        .from("products")
        .delete()
        .eq(
          "product_id",
          productId
        );

    if (rollbackError) {
      console.error(
        "Unable to roll back product creation:",
        rollbackError
      );
    }

    throw new Error(
      inventoryError.message ||
        "The product could not be added to inventory."
    );
  }

  refreshProductPages({
    productId:
      createdProduct.product_id,
    slug: createdProduct.slug
  });

  redirect(
    `/admin/${storefront.slug}/products/${encodeURIComponent(createdProduct.product_id)}?created=1`
  );
}

export async function updateProduct(
  formData
) {
  const user = await requireAdmin();

  const originalProductId =
    requiredText(
      formData,
      "originalProductId"
    );

  if (!originalProductId) {
    throw new Error(
      "Original product ID is required."
    );
  }

  const {
    productId,
    slug,
    sku,
    productData,
    inventoryData
  } = readProductForm(formData);

  const priceTiers =
    readPriceTiers(formData);

  const subscriptionSettings =
    readSubscriptionSettings(
      formData
    );

  const supabase =
    createSupabaseAdmin();

  const existingProduct =
    await getProduct({
      supabase,
      productId:
        originalProductId
    });

  assertProductStore(existingProduct, formData);

  // Stock status on the store (both stores): Available, Limited Stock or
  // Sold Out. Sold Out keeps an active product visible while preventing
  // checkout (inventory availability flag, enforced by the checkout API and
  // the storefront data); stock quantities stay untouched. Limited Stock
  // only adds a label on the store. "soldOut" is the older checkbox.
  const stockStatus = String(formData.get("stockStatus") || "");
  const isSoldOut =
    stockStatus === "sold_out" ||
    formData.get("soldOut") === "on";
  const hasStockStatus = formData.has("stockStatus");

  await assertIdentifiersAvailable({
    supabase,
    productId,
    slug,
    sku,
    excludeProductId:
      originalProductId
  });

  const {
    error: productError
  } = await supabase
    .from("products")
    .update({
      ...productData,
      updated_by_user_id: user.id,
      updated_by_email:
        user.email || null
    })
    .eq(
      "product_id",
      originalProductId
    )
    .is("deleted_at", null);

  if (productError) {
    console.error(
      "Unable to update product:",
      productError
    );

    throw new Error(
      productError.message ||
        "Unable to update product."
    );
  }

  const {
    error: inventoryError
  } = await supabase
    .from("inventory")
    .update({
      product_id: productId,
      product_name: productData.title,

      stock_quantity:
        inventoryData.stock_quantity,

      low_stock_threshold:
        inventoryData.low_stock_threshold,

      is_active:
        productData.is_active && !isSoldOut,

      // Only when the form has the field (other forms leave it alone).
      ...(hasStockStatus
        ? { limited_stock: stockStatus === "limited" }
        : {})
    })
    .eq(
      "product_id",
      originalProductId
    );

  if (inventoryError) {
    console.error(
      "Unable to update product inventory:",
      inventoryError
    );

    const { error: rollbackError } =
      await supabase
        .from("products")
        .update({
          product_id:
            existingProduct.product_id,
          slug:
            existingProduct.slug,
          sku:
            existingProduct.sku,
          title:
            existingProduct.title,
          short_description:
            existingProduct.short_description,
          description:
            existingProduct.description,
          category:
            existingProduct.category,
          subcategory:
            existingProduct.subcategory,
          price_cents:
            existingProduct.price_cents,
          compare_at_price:
            existingProduct.compare_at_price,
          cost_cents:
            existingProduct.cost_cents,
          currency:
            existingProduct.currency,
          pack_size:
            existingProduct.pack_size,
          unit_label:
            existingProduct.unit_label,
          weight_label:
            existingProduct.weight_label,
          status:
            existingProduct.status,
          is_active:
            existingProduct.is_active,
          featured:
            existingProduct.featured,
          best_seller:
            existingProduct.best_seller,
          new_arrival:
            existingProduct.new_arrival,
          display_order:
            existingProduct.display_order,
          taxable:
            existingProduct.taxable,
          requires_shipping:
            existingProduct.requires_shipping,
          seo_title:
            existingProduct.seo_title,
          seo_description:
            existingProduct.seo_description
        })
        .eq(
          "product_id",
          productId
        );

    if (rollbackError) {
      console.error(
        "Unable to roll back product update:",
        rollbackError
      );
    }

    throw new Error(
      inventoryError.message ||
        "The product was not updated because the inventory record could not be changed."
    );
  }

  /*
   * Save quantity / bulk pricing.
   *
   * We replace the existing tiers with the values
   * submitted from the admin product editor.
   */
  const {
    error: deletePriceTiersError
  } = await supabase
    .from("product_price_tiers")
    .delete()
    .eq("product_id", originalProductId);

  if (deletePriceTiersError) {
    console.error(
      "Unable to remove existing price tiers:",
      deletePriceTiersError
    );

    throw new Error(
      deletePriceTiersError.message ||
        "Unable to update product quantity pricing."
    );
  }

  if (priceTiers.length > 0) {
    const priceTierRows =
      priceTiers.map(
        (tier) => ({
          product_id: productId,

          min_quantity:
            tier.min_quantity,

          max_quantity:
            tier.max_quantity,

          unit_price_cents:
            tier.unit_price_cents,

          tier_name:
            tier.tier_name,

          sort_order:
            tier.sort_order,

          is_active:
            tier.is_active
        })
      );

    const {
      error: insertPriceTiersError
    } = await supabase
      .from("product_price_tiers")
      .insert(priceTierRows);

    if (insertPriceTiersError) {
      console.error(
        "Unable to save product price tiers:",
        insertPriceTiersError
      );

      throw new Error(
        insertPriceTiersError.message ||
          "Unable to save product quantity pricing."
      );
    }
  }

    /*
  * Save Subscribe & Save configuration.
  */
  const {
    error: subscriptionSettingsError
  } = await supabase
    .from(
      "product_subscription_settings"
    )
    .upsert(
      {
        product_id: productId,

        is_enabled:
          subscriptionSettings.isEnabled,

        discount_percent:
          subscriptionSettings.discountPercent,

        minimum_quantity:
          subscriptionSettings.minimumQuantity,

        updated_at:
          new Date().toISOString()
      },
      {
        onConflict: "product_id"
      }
    );

  if (subscriptionSettingsError) {
    console.error(
      "Unable to save subscription settings:",
      subscriptionSettingsError
    );

    throw new Error(
      subscriptionSettingsError.message ||
        "Unable to save Subscribe & Save settings."
    );
  }

  /*
  * Replace the allowed delivery frequencies
  * with the values selected in the product editor.
  */
  const {
    error: deleteFrequenciesError
  } = await supabase
    .from(
      "product_subscription_frequencies"
    )
    .delete()
    .eq("product_id", productId);

  if (deleteFrequenciesError) {
    console.error(
      "Unable to remove subscription frequencies:",
      deleteFrequenciesError
    );

    throw new Error(
      deleteFrequenciesError.message ||
        "Unable to update subscription delivery frequencies."
    );
  }

  if (
    subscriptionSettings.frequencies
      .length > 0
  ) {
    const frequencyRows =
      subscriptionSettings.frequencies.map(
        (frequency) => ({
          product_id: productId,

          interval_unit:
            frequency.interval_unit,

          interval_count:
            frequency.interval_count,

          label:
            frequency.label,

          sort_order:
            frequency.sort_order,

          is_active: true,

          updated_at:
            new Date().toISOString()
        })
      );

    const {
      error: insertFrequenciesError
    } = await supabase
      .from(
        "product_subscription_frequencies"
      )
      .insert(frequencyRows);

    if (insertFrequenciesError) {
      console.error(
        "Unable to save subscription frequencies:",
        insertFrequenciesError
      );

      throw new Error(
        insertFrequenciesError.message ||
          "Unable to save subscription delivery frequencies."
      );
    }
  }

  refreshProductPages({
    productId:
      originalProductId,
    slug:
      existingProduct.slug
  });

  refreshProductPages({
    productId,
    slug
  });

  // The tabbed editor sends returnTo=edit: stay on the same page and tab.
  if (String(formData.get("returnTo") || "") === "edit") {
    const tab = normalizeProductEditTab(formData.get("returnTab"));
    const query = new URLSearchParams({ saved: String(Date.now()) });

    if (tab !== "details") {
      query.set("tab", tab);
    }

    redirect(
      productAdminPath(existingProduct, productId, `/edit?${query}`)
    );
  }

  redirect(
    productAdminPath(existingProduct, productId, "?updated=1")
  );
}

export async function archiveProduct(
  formData
) {
  const user = await requireAdmin();

  const productId = requiredText(
    formData,
    "productId"
  );

  if (!productId) {
    throw new Error(
      "Product ID is required."
    );
  }

  const supabase =
    createSupabaseAdmin();

  const product = await getProduct({
    supabase,
    productId
  });

  assertProductStore(product, formData);

  const {
    error: productError
  } = await updateProductRow(supabase, productId, {
      status: "archived",
      is_active: false,
      archived_at:
        new Date().toISOString(),
      updated_by_user_id: user.id,
      updated_by_email:
        user.email || null
    });

  if (productError) {
    throw new Error(
      productError.message ||
        "Unable to archive product."
    );
  }

  const {
    error: inventoryError
  } = await supabase
    .from("inventory")
    .update({
      is_active: false
    })
    .eq("product_id", productId);

  if (inventoryError) {
    console.error(
      "Unable to deactivate archived inventory:",
      inventoryError
    );
  }

  refreshProductPages({
    productId,
    slug: product.slug
  });

  redirect(
    productReturnPath(formData, product, productId, "?archived=1")
  );
}

export async function restoreProduct(
  formData
) {
  const user = await requireAdmin();

  const productId = requiredText(
    formData,
    "productId"
  );

  const restoreAs = normalizeStatus(
    requiredText(
      formData,
      "restoreAs"
    ) || "draft"
  );

  if (restoreAs === "archived") {
    throw new Error(
      "Restore status must be Draft or Active."
    );
  }

  if (!productId) {
    throw new Error(
      "Product ID is required."
    );
  }

  const supabase =
    createSupabaseAdmin();

  const product = await getProduct({
    supabase,
    productId
  });

  assertProductStore(product, formData);

  const {
    error: productError
  } = await updateProductRow(supabase, productId, {
      status: restoreAs,
      is_active:
        restoreAs === "active",
      archived_at: null,
      updated_by_user_id: user.id,
      updated_by_email:
        user.email || null
    });

  if (productError) {
    throw new Error(
      productError.message ||
        "Unable to restore product."
    );
  }

  const {
    error: inventoryError
  } = await supabase
    .from("inventory")
    .update({
      is_active:
        restoreAs === "active"
    })
    .eq("product_id", productId);

  if (inventoryError) {
    console.error(
      "Unable to update restored inventory:",
      inventoryError
    );
  }

  refreshProductPages({
    productId,
    slug: product.slug
  });

  redirect(
    productReturnPath(formData, product, productId, "?restored=1")
  );
}

export async function deleteProductPermanently(
  formData
) {
  await requireAdmin();

  const productId = requiredText(
    formData,
    "productId"
  );

  const confirmation =
    requiredText(
      formData,
      "confirmation"
    );

  if (!productId) {
    throw new Error(
      "Product ID is required."
    );
  }

  if (confirmation !== productId) {
    throw new Error(
      "Enter the exact product ID to confirm permanent deletion."
    );
  }

  const supabase =
    createSupabaseAdmin();

  const product = await getProduct({
    supabase,
    productId
  });

  assertProductStore(product, formData);

  /*
   * Never erase a product that orders, stock history, subscriptions,
   * samples, wholesale quotes or reviews refer to. Archive it instead.
   */
  const { canDeletePermanently, blockers } =
    await getProductDeleteBlockers(
      supabase,
      productId
    );

  if (!canDeletePermanently) {
    throw new Error(
      `This product has ${blockers
        .map(describeBlocker)
        .join(", ")}, so it cannot be permanently deleted. Archive it instead.`
    );
  }

  // 1. Collect image storage paths BEFORE database deletion
  const {
    data: productImages,
    error: imageReadError
  } = await supabase
    .from("product_images")
    .select(
      "storage_bucket, storage_path"
    )
    .eq("product_id", productId);

  if (imageReadError) {
    throw new Error(
      imageReadError.message ||
        "Unable to load product images before deletion."
    );
  }

  const storagePaths = (
    productImages || []
  )
    .filter(
      (image) =>
        image.storage_bucket ===
          PRODUCT_IMAGE_BUCKET &&
        image.storage_path
    )
    .map(
      (image) => image.storage_path
    );

  // 2. Remove the rows that exist only for this product, then the product.
  for (const table of PRODUCT_OWNED_TABLES) {
    const { error: childDeleteError } =
      await supabase
        .from(table)
        .delete()
        .eq("product_id", productId);

    if (childDeleteError) {
      throw new Error(
        `Unable to remove the product's ${table.replaceAll("_", " ")}: ${
          childDeleteError.message || "unknown error"
        }`
      );
    }
  }

  const {
    error: productDeleteError
  } = await supabase
    .from("products")
    .delete()
    .eq("product_id", productId);

  if (productDeleteError) {
    throw new Error(
      productDeleteError.message ||
        "Unable to permanently delete product."
    );
  }

  // 3. Clean up Storage files AFTER successful database removal
  if (storagePaths.length > 0) {
    const {
      error: storageDeleteError
    } = await supabase.storage
      .from(PRODUCT_IMAGE_BUCKET)
      .remove(storagePaths);

    if (storageDeleteError) {
      console.error(
        "Product was deleted, but some image files could not be removed from storage:",
        storageDeleteError
      );
    }
  }

  refreshProductPages({
    productId,
    slug: product.slug
  });

  const store = getAdminStorefrontById(
    product.storefront
  );

  redirect(
    store
      ? `/admin/${store.slug}/products?deleted=1`
      : "/admin/select-store"
  );
}
