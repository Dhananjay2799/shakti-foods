"use client";

import Link from "next/link";
import { trackAddToCart } from "@/lib/analytics";
import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import {
  Leaf,
  Sparkles,
  UsersRound,
  Wheat,
  ShoppingCart,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

import { useCart } from "@/components/CartProvider";
import { formatPrice } from "@/lib/data";
import { useInventory } from "@/hooks/useInventory";

/*
 * Sale price in red with the regular price crossed out beside it, the same
 * as the product cards on /products. Only the red price shows when there
 * is no higher regular price.
 */
function ShowcasePrice({ product, className = "", size = "text-[18px]" }) {
  const compareAtPrice = Number(product.compareAtPrice || 0);
  const hasDiscount =
    compareAtPrice > 0 &&
    compareAtPrice > Number(product.unitPrice || 0);

  return (
    <div className={`flex items-end gap-2 ${className}`}>
      <span
        className={`
          font-sans
          ${size}
          font-extrabold
          leading-none
          tracking-[-0.02em]
          text-[#c90019]
        `}
      >
        {hasDiscount ? <span className="sr-only">Sale price </span> : null}
        {formatPrice(product.unitPrice)}
      </span>

      {hasDiscount ? (
        <span className="pb-[1px] text-[11px] leading-none text-[#8d857d] line-through">
          <span className="sr-only">Regular price </span>
          {formatPrice(compareAtPrice)}
        </span>
      ) : null}
    </div>
  );
}

/* "Limited Stock" set in admin (still for sale). */
function LimitedStockTag({ className = "" }) {
  return (
    <span
      className={`flex w-fit items-center rounded-full bg-[#fff1d6] px-2.5 py-1 text-[11px] font-bold text-[#a15c00] shadow-sm ring-1 ring-[#f3d49a] ${className}`}
    >
      Limited Stock
    </span>
  );
}

/* =========================================================
   DESKTOP & MOBILE BENEFITS
========================================================= */

const desktopBenefits = [
  {
    icon: Leaf,
    title: "Naturally Aged",
    text: "Time brings out the extraordinary."
  },
  {
    icon: Wheat,
    title: "Extra Long Grain",
    text: "Elegant grains. Exceptional dining."
  },
  {
    icon: Sparkles,
    title: "Premium Quality",
    text: "A higher standard in every grain."
  },
  {
    icon: UsersRound,
    title: "Trusted by Families",
    text: "Around the world."
  }
];

/* =========================================================
   HELPERS
========================================================= */

function getAvailableStock(inventoryItem) {
  if (!inventoryItem) {
    return null;
  }

  return Math.max(
    Number(inventoryItem.stock_quantity || 0) -
      Number(inventoryItem.reserved_quantity || 0),
    0
  );
}

function getProductDescription(product) {
  return (
    product.subtitle ||
    product.shortDescription ||
    product.short_description ||
    "Aromatic. Fluffy. Always a family favorite."
  );
}

/* =========================================================
   DESKTOP PRODUCT CARD
========================================================= */

function RiceProductCard({
  product,
  index,
  onAddToCart
}) {
  const { getStock, loading } = useInventory();

  const liveInventory = getStock(product.id);

  const inventoryItem =
    liveInventory ||
    product.inventory ||
    null;

  const availableStock = getAvailableStock(inventoryItem);

  const inventoryActive =
    inventoryItem
      ? inventoryItem.is_active !== false
      : true;

  // Sold Out: marked Sold Out in admin, or no stock left.
  const isOutOfStock =
    (Boolean(inventoryItem) &&
      (!inventoryActive || availableStock <= 0)) ||
    product.soldOut === true;

  // "Limited Stock" set in admin (still for sale).
  const isLimitedStock =
    !isOutOfStock &&
    (inventoryItem
      ? inventoryItem.limited_stock === true
      : product.limitedStock === true);

  const canAddToCart =
    !loading &&
    !isOutOfStock &&
    product.canCheckout &&
    product.unitPrice !== null &&
    product.unitPrice > 0;

  return (
    <motion.article
      initial={{
        opacity: 0,
        y: 18
      }}
      whileInView={{
        opacity: 1,
        y: 0
      }}
      viewport={{ once: true }}
      transition={{
        duration: 0.4,
        delay: index * 0.06
      }}
      className="
        relative
        flex
        h-full
        flex-col
        overflow-hidden
        rounded-[10px]
        border
        border-black/[0.08]
        bg-white
        p-[10px]
        shadow-[0_2px_10px_rgba(0,0,0,0.04)]
      "
    >
      {/* "Limited Stock" set in admin: top-right corner of the card. */}
      {isLimitedStock ? (
        <LimitedStockTag className="absolute right-2.5 top-2.5 z-10" />
      ) : null}

      {/* PRODUCT IMAGE */}
      <Link
        href={`/products/${product.slug}`}
        className="
          flex
          h-[190px]
          items-center
          justify-center
          overflow-hidden
          rounded-[7px]
          bg-[#fffdfa]
        "
      >
        <img
          src={
            product.image ||
            "/images/product-placeholder.png"
          }
          alt={product.name}
          loading="lazy"
          className="
            h-full
            w-full
            object-contain
            p-1
            transition-transform
            duration-300
            hover:scale-[1.025]
          "
        />
      </Link>

      {/* PRODUCT INFORMATION */}
      <div
        className="
          flex
          flex-1
          flex-col
          px-1
          pb-1
          pt-3
        "
      >
        <Link href={`/products/${product.slug}`}>
          <h3
            className="
              font-sans
              text-[12px]
              font-bold
              leading-[1.15]
              tracking-[-0.01em]
              text-[#171717]
            "
          >
            {product.name}
          </h3>
        </Link>

        <p
          className="
            mt-2
            line-clamp-2
            min-h-[30px]
            text-[10px]
            leading-[1.35]
            text-black/65
          "
        >
          {getProductDescription(product)}
        </p>

        <div className="mt-auto pt-3">
          <ShowcasePrice product={product} size="text-[18px]" />

          <button
            type="button"
            disabled={!canAddToCart}
            onClick={() =>
              onAddToCart(
                product,
                availableStock,
                canAddToCart
              )
            }
            className="
              mt-3
              inline-flex
              h-[32px]
              w-full
              items-center
              justify-center
              gap-2
              rounded-[4px]
              bg-[#c90019]
              px-4
              text-[10px]
              font-bold
              text-white
              transition
              hover:bg-[#aa0015]
              disabled:cursor-not-allowed
              disabled:bg-black/25
            "
          >
            <ShoppingCart
              size={12}
              strokeWidth={2}
            />

            {/* Real label from the start (also what Google reads); the
                button stays disabled until live stock has loaded. */}
            {isOutOfStock
              ? "Sold Out"
              : product.canCheckout
                ? "Add to Cart"
                : "Unavailable"}
          </button>
        </div>
      </div>
    </motion.article>
  );
}

/* =========================================================
   MOBILE PRODUCT CARD
========================================================= */

function MobileProductCard({
  product,
  onAddToCart
}) {
  const { getStock, loading } = useInventory();

  const liveInventory = getStock(product.id);

  const inventoryItem =
    liveInventory ||
    product.inventory ||
    null;

  const availableStock = getAvailableStock(inventoryItem);

  const inventoryActive =
    inventoryItem
      ? inventoryItem.is_active !== false
      : true;

  // Sold Out: marked Sold Out in admin, or no stock left.
  const isOutOfStock =
    (Boolean(inventoryItem) &&
      (!inventoryActive || availableStock <= 0)) ||
    product.soldOut === true;

  // "Limited Stock" set in admin (still for sale).
  const isLimitedStock =
    !isOutOfStock &&
    (inventoryItem
      ? inventoryItem.limited_stock === true
      : product.limitedStock === true);

  const canAddToCart =
    !loading &&
    !isOutOfStock &&
    product.canCheckout &&
    product.unitPrice !== null &&
    product.unitPrice > 0;

  return (
    <motion.article
      initial={{
        opacity: 0,
        x: 14
      }}
      animate={{
        opacity: 1,
        x: 0
      }}
      transition={{
        duration: 0.25
      }}
      className="
        relative
        mx-auto
        w-full
        max-w-[315px]
        overflow-hidden
        rounded-[12px]
        border
        border-black/[0.08]
        bg-white
        px-3
        pb-4
        pt-2
        text-center
        shadow-[0_3px_14px_rgba(0,0,0,0.05)]
      "
    >
      {/* "Limited Stock" set in admin: top-right corner of the card. */}
      {isLimitedStock ? (
        <LimitedStockTag className="absolute right-3 top-3 z-10" />
      ) : null}

      {/* PRODUCT IMAGE */}
      <Link
        href={`/products/${product.slug}`}
        className="
          mx-auto
          flex
          h-[190px]
          w-full
          items-center
          justify-center
          overflow-hidden
        "
      >
        <img
          src={
            product.image ||
            "/images/product-placeholder.png"
          }
          alt={product.name}
          className="
            h-full
            w-full
            object-contain
            p-1
          "
        />
      </Link>

      {/* PRODUCT DATA */}
      <div className="px-1 pt-2">
        <Link href={`/products/${product.slug}`}>
          <h3
            className="
              mx-auto
              max-w-[280px]
              font-sans
              text-[13px]
              font-bold
              leading-[1.15]
              tracking-[-0.01em]
              text-[#171717]
            "
          >
            {product.name}
          </h3>
        </Link>

        <p
          className="
            mx-auto
            mt-2
            line-clamp-2
            max-w-[270px]
            text-[10px]
            leading-[1.35]
            text-black/65
          "
        >
          {getProductDescription(product)}
        </p>

        <ShowcasePrice
          product={product}
          className="mt-3"
          size="text-[20px]"
        />
      </div>

      {/* ADD TO CART */}
      <button
        type="button"
        disabled={!canAddToCart}
        onClick={() =>
          onAddToCart(
            product,
            availableStock,
            canAddToCart
          )
        }
        className="
          mt-3
          inline-flex
          h-[38px]
          w-full
          items-center
          justify-center
          gap-2
          rounded-[4px]
          bg-[#c90019]
          px-4
          text-[12px]
          font-bold
          text-white
          transition
          active:scale-[0.99]
          disabled:cursor-not-allowed
          disabled:bg-black/25
        "
      >
        <ShoppingCart
          size={15}
          strokeWidth={2}
        />

        {/* Real label from the start (also what Google reads); the
            button stays disabled until live stock has loaded. */}
        {isOutOfStock
          ? "Sold Out"
          : product.canCheckout
            ? "Add to Cart"
            : "Unavailable"}
      </button>
    </motion.article>
  );
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function RiceSizeShowcaseV3({
  products = []
}) {
  const { addItem } = useCart();

  const riceProducts = useMemo(
    () =>
      products
        .filter(
          (product) =>
            product.categoryId === "rice"
        )
        .sort((first, second) => {
          const firstOrder = Number(
            first.displayOrder ??
              first.display_order ??
              999
          );

          const secondOrder = Number(
            second.displayOrder ??
              second.display_order ??
              999
          );

          return firstOrder - secondOrder;
        }),
    [products]
  );

  const [activeIndex, setActiveIndex] = useState(0);

  if (riceProducts.length === 0) {
    return null;
  }

  const safeActiveIndex = Math.min(
    activeIndex,
    riceProducts.length - 1
  );

  const activeProduct = riceProducts[safeActiveIndex];

  function showPreviousProduct() {
    setActiveIndex((current) => {
      if (riceProducts.length <= 1) {
        return 0;
      }

      return current <= 0
        ? riceProducts.length - 1
        : current - 1;
    });
  }

  function showNextProduct() {
    setActiveIndex((current) => {
      if (riceProducts.length <= 1) {
        return 0;
      }

      return current >= riceProducts.length - 1
        ? 0
        : current + 1;
    });
  }

  function handleAddToCart(
    product,
    availableStock,
    canAddToCart
  ) {
    if (!canAddToCart) {
      return;
    }

    const added = addItem(
      {
        ...product,
        storefront: "shakti_foods"
      },
      {
        availableStock,
        storefront: "shakti_foods"
      }
    );

    if (added?.success) {

      trackAddToCart(product);

    }


    if (
      added?.reason === "storefront_mismatch"
    ) {
      alert(
        "Your cart contains Simpli Ecoware products. Clear the cart before adding Shakti Foods products."
      );
      return;
    }

    if (added?.reason === "out_of_stock") {
      alert(
        "This product is currently sold out."
      );
    }
  }

  return (
    <section
      className="
        overflow-hidden
        bg-[#fffdfa]
        text-[#171717]
      "
    >
      {/* =================================================
          MOBILE
      ================================================= */}

      <div className="lg:hidden">
        {/* MOBILE HEADING */}
        <div
          className="
            px-5
            pb-3
            pt-5
            text-center
          "
        >
          <div
            className="
              text-[10px]
              font-black
              uppercase
              tracking-[0.25em]
              text-[#c90019]
            "
          >
            Our Signature
          </div>

          <h2
            className="
              mx-auto
              mt-1.5
              max-w-[330px]
              font-display
              text-[28px]
              font-bold
              leading-[1.02]
              tracking-[-0.02em]
              text-[#151515]
            "
          >
            Premium Basmati Rice Collection
          </h2>
        </div>

        {/* MOBILE PRODUCT + CAROUSEL ARROWS */}
        <div className="relative px-8">
          <MobileProductCard
            key={activeProduct.id}
            product={activeProduct}
            onAddToCart={handleAddToCart}
          />

          {riceProducts.length > 1 && (
            <>
              {/* Previous */}
              <button
                type="button"
                onClick={showPreviousProduct}
                aria-label="Previous rice product"
                className="
                  absolute
                  left-[10px]
                  top-[42%]
                  z-20
                  flex
                  h-[42px]
                  w-[42px]
                  -translate-y-1/2
                  items-center
                  justify-center
                  rounded-full
                  bg-[#c90019]
                  text-white
                  shadow-[0_7px_20px_rgba(201,0,25,0.28)]
                  ring-4
                  ring-white/80
                  transition
                  duration-200
                  hover:scale-105
                  hover:bg-[#ae0016]
                  active:scale-95
                "
              >
                <ChevronLeft
                  size={24}
                  strokeWidth={2.4}
                />
              </button>

              {/* Next */}
              <button
                type="button"
                onClick={showNextProduct}
                aria-label="Next rice product"
                className="
                  absolute
                  right-[10px]
                  top-[42%]
                  z-20
                  flex
                  h-[42px]
                  w-[42px]
                  -translate-y-1/2
                  items-center
                  justify-center
                  rounded-full
                  bg-[#c90019]
                  text-white
                  shadow-[0_7px_20px_rgba(201,0,25,0.28)]
                  ring-4
                  ring-white/80
                  transition
                  duration-200
                  hover:scale-105
                  hover:bg-[#ae0016]
                  active:scale-95
                "
              >
                <ChevronRight
                  size={24}
                  strokeWidth={2.4}
                />
              </button>
            </>
          )}
        </div>

        {/* CAROUSEL DOTS */}
        {riceProducts.length > 1 ? (
          <div
            className="
              flex
              items-center
              justify-center
              gap-2
              pb-3
              pt-3
            "
          >
            {riceProducts.map((product, index) => (
              <button
                key={product.id}
                type="button"
                aria-label={`Show ${product.name}`}
                onClick={() => setActiveIndex(index)}
                className={[
                  "h-[7px] w-[7px] rounded-full transition-all",
                  index === safeActiveIndex
                    ? "scale-110 bg-[#c90019]"
                    : "bg-black/15"
                ].join(" ")}
              />
            ))}
          </div>
        ) : (
          <div className="h-4" />
        )}

        {/* MOBILE BOTTOM BENEFITS */}
        <div
          className="
            mt-0
            border-t
            border-black/[0.08]
            bg-white
            px-3
            py-4
          "
        >
          <div
            className="
              mx-auto
              grid
              max-w-[410px]
              grid-cols-4
              items-center
            "
          >
            {desktopBenefits.map(
              ({ icon: Icon, title }, index) => (
                <div
                  key={title}
                  className={`
                    relative
                    flex
                    min-w-0
                    flex-col
                    items-center
                    justify-center
                    px-1
                    text-center

                    ${
                      index !== desktopBenefits.length - 1
                        ? "after:absolute after:right-0 after:top-1/2 after:h-[34px] after:w-px after:-translate-y-1/2 after:bg-black/[0.12]"
                        : ""
                    }
                  `}
                >
                  <Icon
                    size={25}
                    strokeWidth={1.8}
                    className="text-[#c90019]"
                  />

                  <div
                    className="
                      mt-2
                      max-w-[82px]
                      text-[8px]
                      font-bold
                      leading-[1.1]
                      tracking-[-0.02em]
                      text-[#171717]
                    "
                  >
                    {title}
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      </div>

      {/* =================================================
          DESKTOP
      ================================================= */}

      <div
        className="
          hidden
          px-6
          py-14
          lg:block
          xl:px-10
          xl:py-16
        "
      >
        <div className="mx-auto max-w-[1440px]">
          {/* DESKTOP HEADING */}
          <div className="text-center">
            <div
              className="
                text-[10px]
                font-black
                uppercase
                tracking-[0.28em]
                text-[#c90019]
              "
            >
              Our Signature
            </div>

            <h2
              className="
                mt-1
                font-display
                text-[38px]
                font-bold
                leading-none
                tracking-[-0.025em]
                text-[#161616]
                xl:text-[42px]
              "
            >
              Premium Basmati Rice Collection
            </h2>

            <p className="mt-2 text-[13px] text-black/55">
              Exceptional quality. Unforgettable meals. For the people who matter most.
            </p>
          </div>

          {/* PRODUCTS + BENEFITS */}
          <div
            className="
              mx-auto
              mt-7
              grid
              max-w-[1260px]
              grid-cols-[minmax(0,1fr)_275px]
              gap-8
            "
          >
            {/* PRODUCT CARDS */}
            <div
              className="
                grid
                grid-cols-3
                items-stretch
                gap-3
              "
            >
              {riceProducts
                .slice(0, 3)
                .map((product, index) => (
                  <RiceProductCard
                    key={product.id}
                    product={product}
                    index={index}
                    onAddToCart={handleAddToCart}
                  />
                ))}
            </div>

            {/* DESKTOP BENEFITS */}
            <aside
              className="
                flex
                flex-col
                justify-center
                gap-5
                py-2
              "
            >
              {desktopBenefits.map(
                ({ icon: Icon, title, text }) => (
                  <div
                    key={title}
                    className="flex items-center gap-4"
                  >
                    <div
                      className="
                        flex
                        h-[66px]
                        w-[66px]
                        shrink-0
                        items-center
                        justify-center
                        rounded-full
                        border
                        border-[#e8c99d]
                        bg-[#fffaf3]
                      "
                    >
                      <Icon
                        size={30}
                        strokeWidth={1.6}
                        className="text-[#c47b20]"
                      />
                    </div>

                    <div>
                      <div
                        className="
                          text-[12px]
                          font-extrabold
                          leading-tight
                          text-[#171717]
                        "
                      >
                        {title}
                      </div>

                      <p
                        className="
                          mt-1
                          max-w-[155px]
                          text-[10px]
                          leading-[1.35]
                          text-black/55
                        "
                      >
                        {text}
                      </p>
                    </div>
                  </div>
                )
              )}
            </aside>
          </div>

          {/* VIEW ALL */}
          <div className="mt-7 text-center">
            <Link
              href="/products"
              className="
                inline-flex
                items-center
                justify-center
                border-b
                border-[#c90019]
                pb-1
                text-[13px]
                font-bold
                text-[#c90019]
                transition
                hover:text-[#990014]
              "
            >
              View All Rice Products
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}