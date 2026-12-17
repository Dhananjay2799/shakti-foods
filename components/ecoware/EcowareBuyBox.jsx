"use client";

import { useState } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { trackAddToCart } from "@/lib/analytics";

/*
 * Simpli Ecoware product page: price, stock, "Packs" counter and Add to
 * Cart.
 *   Desktop: one card (price · stock · packs · Add to Cart).
 *   Phone:   a packs row in the page, and a bar fixed to the bottom of the
 *            screen with the price and Add to Cart.
 *
 * Once the product is in the cart, the Packs counter shows the cart's
 * quantity and + / − change the cart directly (− at 1 removes it), and the
 * button becomes "View Cart". Before that, the counter picks how many packs
 * "Add to Cart" adds.
 *
 * product      cart item ({ id, slug, name, title, image, unitPrice })
 * packCount    pieces per pack (e.g. 50), or null if unknown
 * unit         ["tray", "trays"]: what one piece is called
 */

const GREEN = "#1f4d2b";

function money(amount) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    Number.isFinite(Number(amount)) ? Number(amount) : 0
  );
}

function Stepper({ quantity, setQuantity, max, disabled, size = "md", onDecrease, onIncrease, canRemove = false }) {
  const box = size === "sm" ? "h-9" : "h-10";
  const button = size === "sm" ? "w-9" : "w-10";
  const removes = canRemove && quantity <= 1;

  return (
    <div
      className={`inline-flex ${box} items-center overflow-hidden rounded-full border border-black/15 bg-white`}
      role="group"
      aria-label="Number of packs"
    >
      <button
        type="button"
        onClick={onDecrease || (() => setQuantity((value) => Math.max(1, value - 1)))}
        disabled={disabled || (quantity <= 1 && !canRemove)}
        aria-label={removes ? "Remove from cart" : "One pack fewer"}
        className={`grid h-full ${button} place-items-center text-black transition hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-35`}
      >
        <Minus size={16} aria-hidden="true" />
      </button>
      <span className="min-w-[2.25rem] text-center text-sm font-bold tabular-nums" aria-live="polite">
        {quantity}
      </span>
      <button
        type="button"
        onClick={onIncrease || (() => setQuantity((value) => Math.min(max, value + 1)))}
        disabled={disabled || quantity >= max}
        aria-label="One pack more"
        className={`grid h-full ${button} place-items-center text-black transition hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-35`}
      >
        <Plus size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

export default function EcowareBuyBox({ product, availableStock = 0, limitedStock = false, packCount = null, unit = ["piece", "pieces"] }) {
  const { addItem, items, increase, decrease, removeItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");

  // Packs of this product already in the cart (0 if none).
  const inCart = Number(items.find((item) => item.id === product.id)?.quantity || 0);

  const inStock = availableStock > 0;
  const price = Number(product.unitPrice || 0);
  const maxPacks = Math.max(1, Math.min(availableStock, 99));
  const perPiece = packCount > 0 ? price / packCount : 0;
  const packLabel = packCount > 0 ? `${packCount} ${unit[1]}` : "pack";

  function addToCart() {
    setMessage("");

    if (!inStock) {
      return;
    }

    let added = 0;

    // One pack at a time, like the Shakti Foods page: the cart checks stock
    // and the store on every pack.
    for (let index = 0; index < quantity; index += 1) {
      const result = addItem({ ...product, storefront: "ecoware" }, { availableStock, storefront: "ecoware" });

      if (!result?.success) {
        if (result?.reason === "storefront_mismatch") {
          setMessage("Your cart has Shakti Foods products. Clear the cart before adding Simpli Ecoware products.");
        } else if (result?.reason === "out_of_stock") {
          setMessage("This product is sold out.");
        } else if (result?.reason !== "stock_limit") {
          setMessage("Couldn't add this product to your cart.");
        }
        break;
      }

      added += 1;
    }

    if (added > 0) {
      trackAddToCart(product, added);
      setQuantity(1);
    }
  }

  function cartDecrease() {
    setMessage("");

    if (inCart <= 1) {
      removeItem(product.id);
      setQuantity(1);
      return;
    }

    decrease(product.id);
  }

  function cartIncrease() {
    setMessage("");

    if (inCart < maxPacks) {
      increase(product.id, availableStock);
    }
  }

  // In the cart: the counter is the cart quantity. Otherwise: packs to add.
  const stepperProps =
    inCart > 0
      ? {
          quantity: inCart,
          setQuantity: () => {},
          max: maxPacks,
          disabled: !inStock,
          onDecrease: cartDecrease,
          onIncrease: cartIncrease,
          canRemove: true
        }
      : { quantity, setQuantity, max: maxPacks, disabled: !inStock };

  const packsLabel = inCart > 0 ? "In your cart" : "Packs";

  const buttonLabel = inStock ? "Add to Cart" : "Sold Out";
  const buttonClass =
    "inline-flex items-center justify-center gap-2.5 rounded-full font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:bg-black/25";

  // "Limited Stock" set in admin: still for sale, amber label.
  const limited = inStock && limitedStock;

  const stock = (
    <span
      className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
        limited ? "text-[#9a5b00]" : inStock ? "text-black" : "text-black/55"
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${limited ? "bg-[#e8a317]" : inStock ? "bg-[#4c9a2a]" : "bg-black/30"}`}
        aria-hidden="true"
      />
      {limited ? "Limited stock" : inStock ? "In stock" : "Sold out"}
    </span>
  );

  const note = message ? (
    <p role="alert" className="mt-3 text-center text-sm text-[#9a3412]">
      {message}
    </p>
  ) : null;

  return (
    <>
      {/* Desktop card */}
      <div className="mt-6 hidden rounded-[20px] border border-[#e6decd] bg-[#fffdf8] p-5 shadow-[0_10px_30px_rgba(38,24,18,0.06)] lg:block">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-[40px] font-black leading-none tracking-[-0.04em]">{money(price)}</span>
              <span className="text-lg font-semibold text-black/70">/ {packLabel}</span>
            </p>
            {perPiece > 0 ? (
              <p className="mt-1.5 text-sm text-black/50">
                {money(perPiece)} per {unit[0]}
              </p>
            ) : null}
          </div>
          <div className="pt-2">{stock}</div>
        </div>

        <div className="mt-5 flex items-center gap-4">
          <span className="text-sm font-semibold">{packsLabel}</span>
          <Stepper {...stepperProps} />
        </div>

        {inCart > 0 ? (
          <Link
            href="/cart"
            className={`mt-5 w-full px-7 py-4 text-lg ${buttonClass}`}
            style={{ backgroundColor: GREEN }}
          >
            <ShoppingCart size={22} aria-hidden="true" />
            View Cart
          </Link>
        ) : (
          <button
            type="button"
            onClick={addToCart}
            disabled={!inStock}
            className={`mt-5 w-full px-7 py-4 text-lg ${buttonClass}`}
            style={{ backgroundColor: inStock ? GREEN : undefined }}
          >
            <ShoppingCart size={22} aria-hidden="true" />
            {buttonLabel}
          </button>
        )}
        {note}
      </div>

      {/* Phone: packs row */}
      <div className="mt-5 flex items-center gap-3 lg:hidden">
        <span className="text-sm font-semibold">{packsLabel}</span>
        <Stepper {...stepperProps} size="sm" />
        {perPiece > 0 ? (
          <span className="ml-1 border-l border-black/15 pl-3 text-sm text-black/55">
            {money(perPiece)} per {unit[0]}
          </span>
        ) : null}
      </div>

      {/* Room under the footer for the bar below (phones only). */}
      <style>{"@media (max-width: 1023px) { body { padding-bottom: 84px; } }"}</style>

      {/* Phone: bar fixed to the bottom of the screen */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-[#fffdf8]/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_rgba(38,24,18,0.08)] backdrop-blur lg:hidden">
        {message ? <p role="alert" className="mb-2 text-center text-xs text-[#9a3412]">{message}</p> : null}
        <div className="flex items-center gap-3">
          <span className="text-[26px] font-black leading-none tracking-[-0.04em]">{money(price)}</span>
          <span className="border-l border-black/15 pl-3 text-xs leading-tight text-black/55">
            {packLabel} /<br />
            pack
          </span>
          {inCart > 0 ? (
            <Link
              href="/cart"
              className={`ml-auto px-6 py-3 text-base ${buttonClass}`}
              style={{ backgroundColor: GREEN }}
            >
              <ShoppingCart size={20} aria-hidden="true" />
              View Cart ({inCart})
            </Link>
          ) : (
            <button
              type="button"
              onClick={addToCart}
              disabled={!inStock}
              className={`ml-auto px-6 py-3 text-base ${buttonClass}`}
              style={{ backgroundColor: inStock ? GREEN : undefined }}
            >
              <ShoppingCart size={20} aria-hidden="true" />
              {buttonLabel}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
