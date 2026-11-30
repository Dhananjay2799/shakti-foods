/*
 * Shown instead of the PayPal button while PayPal is switched off on the
 * live site (NEXT_PUBLIC_PAYPAL_LIVE_ENABLED / PAYPAL_LIVE_ENABLED, see
 * lib/paypal-availability.js): visible, but can't be clicked.
 * className: shape and spacing to match the page's other buttons.
 */
export default function PayPalUnavailableButton({ className = "rounded-xl py-2.5" }) {
  return (
    <button
      type="button"
      disabled
      aria-label="PayPal is temporarily unavailable. Please pay by card."
      className={`w-full cursor-not-allowed bg-[#FFC439] px-6 text-center text-[#003087] opacity-60 ${className}`}
    >
      <span className="block text-xl font-extrabold italic">PayPal</span>
      <span className="block text-xs font-semibold not-italic">
        Temporarily unavailable. Please pay by card.
      </span>
    </button>
  );
}
