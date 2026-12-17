import { SelectField } from "@/components/admin/product-ui";

/*
 * "Stock status on the store" (both stores): Available, Limited Stock or
 * Sold Out. Saved as inventory.is_active (Sold Out = false) and
 * inventory.limited_stock. Read by updateProduct
 * (app/admin/products/product-actions.js) and updateInventorySettings
 * (app/admin/inventory/actions.js) as the form field "stockStatus".
 */

export const STOCK_STATUS_HELP = {
  available: "For sale, with the usual In stock / Ready to Ship label.",
  limited:
    "Still for sale, with a \"Limited Stock\" label on the store. If stock runs out, it shows Sold Out.",
  sold_out:
    "Stays visible on the store but can't be bought. Stock quantities stay unchanged; existing checkout reservations are not cancelled."
};

/** The status an inventory row is in now. */
export function stockStatusOf({ isActive, limitedStock, productActive = true }) {
  if (productActive && isActive === false) {
    return "sold_out";
  }

  return limitedStock ? "limited" : "available";
}

/*
 * helpFor: the status whose meaning to show under the field (the form's
 * current choice). Without it (a page that doesn't re-render on change),
 * all three meanings are shown.
 */
export default function StockStatusSelect({ defaultValue = "available", helpFor, className = "" }) {
  const help = helpFor ? (
    STOCK_STATUS_HELP[helpFor] || STOCK_STATUS_HELP.available
  ) : (
    <>
      <strong>Limited Stock</strong>: {STOCK_STATUS_HELP.limited} <strong>Sold Out</strong>:{" "}
      {STOCK_STATUS_HELP.sold_out}
    </>
  );

  return (
    <SelectField
      label="Stock status on the store"
      name="stockStatus"
      className={className}
      defaultValue={defaultValue}
      help={help}
    >
      <option value="available">Available</option>
      <option value="limited">Limited Stock</option>
      <option value="sold_out">Sold Out</option>
    </SelectField>
  );
}
