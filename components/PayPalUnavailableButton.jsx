/*
 * Shown instead of the PayPal button while PayPal is switched off on the
 * live site (NEXT_PUBLIC_PAYPAL_LIVE_ENABLED / PAYPAL_LIVE_ENABLED, see
 * lib/paypal-availability.js): a plain grey "PayPal" button that can't be
 * clicked. className: shape and padding, so it matches the height of the
 * page's card button.
 */
export default function PayPalUnavailableButton({ className = "rounded-xl py-3.5" }) {
  return (
    <button
      type="button"
      disabled
      aria-label="PayPal (not available right now)"
      className={`block w-full cursor-not-allowed bg-[#E5E5E5] px-6 text-center text-xl font-extrabold italic leading-7 text-[#A3A3A3] ${className}`}
    >
      PayPal
    </button>
  );
}
