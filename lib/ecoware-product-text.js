/*
 * Simpli Ecoware product names and pack sizes, shared by the product page
 * and the product cards (Home, Products, You May Also Like).
 */

/*
 * The name without the brand (every product is Simpli Ecoware, and the
 * brand is already on the page): "Simpli Ecoware 5 CP Meal Tray" ->
 * "5-Compartment Meal Tray".
 */
export function displayTitle(title) {
  const name = String(title || "")
    .replace(/^simpli\s+eco\s*ware\s+/i, "")
    .replace(/\b(\d+)\s*CP\b/i, "$1-Compartment")
    .trim();

  return name || String(title || "");
}

/* Pieces per pack from "50 pieces per pack" / "25 PCS" (null if unknown). */
export function piecesPerPack(product) {
  const match = String(product?.packSize || product?.pack_size || "").match(
    /(\d+)\s*(?:pieces|piece|pcs|pc|ct|count)\b/i
  );
  const count = match ? Number(match[1]) : NaN;

  return Number.isFinite(count) && count > 0 ? count : null;
}

/* What one piece is called, from the product name. */
export function pieceName(title) {
  const name = String(title || "").toLowerCase();

  if (/\btray/.test(name)) return ["tray", "trays"];
  if (/\bplate/.test(name)) return ["plate", "plates"];
  if (/\bbowl/.test(name)) return ["bowl", "bowls"];
  if (/\b(box|container|clamshell)/.test(name)) return ["box", "boxes"];
  if (/\bcup/.test(name)) return ["cup", "cups"];

  return ["piece", "pieces"];
}

/*
 * Pack size and price per piece for a product card, e.g.
 * "50 trays · $0.40 each". null when the pack size is unknown.
 */
export function packSummary(product, price) {
  const count = piecesPerPack(product);
  const amount = Number(price ?? product?.unitPrice ?? product?.price ?? 0);

  if (!count) {
    return null;
  }

  const [, plural] = pieceName(product?.title || product?.name);
  const each =
    amount > 0
      ? ` · ${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount / count)} each`
      : "";

  return `${count} ${plural}${each}`;
}
