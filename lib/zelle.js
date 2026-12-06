/*
 * Zelle details shown when a customer taps "Zelle" at checkout or on
 * "Pay a custom amount" (components/ZelleButton.jsx).
 *
 * No order is saved for Zelle: the customer pays in their bank's app,
 * then sends their order on WhatsApp so it can be shipped.
 *
 * The Zelle button only appears once `name` and `handle` are filled in.
 */
export const ZELLE = {
  // Name on the Zelle account, as customers will see it in their bank app.
  name: "United 5 Investment LLC",
  // Email or US mobile number the Zelle account is registered with.
  handle: "united5investment@gmail.com",
  // QR code from the bank app (Zelle → "My QR code"), in public/images.
  // Leave empty to show the details without a QR code.
  qrImage: "/images/zelle-qr.png"
};

export function isZelleConfigured() {
  return Boolean(String(ZELLE.name).trim() && String(ZELLE.handle).trim());
}
