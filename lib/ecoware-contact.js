import { whatsappLink } from "@/lib/site";
import { getPolicyContact } from "@/lib/store-policies";

/*
 * How Simpli Ecoware customers reach us: the contact page, the "Need help?"
 * band and the footer. Same phone, email and hours as the Ecoware policy
 * pages (FAQ, Shipping, Returns), so they always agree.
 */
export const ECOWARE_WHATSAPP_MESSAGE =
  "Hello, I want information about Simpli Ecoware products.";

export function getEcowareContact() {
  const contact = getPolicyContact();

  return {
    phone: contact.phone,
    phoneHref: `tel:${contact.phoneRaw}`,
    whatsappHref: whatsappLink(ECOWARE_WHATSAPP_MESSAGE),
    email: contact.email,
    emailHref: `mailto:${contact.email}?subject=${encodeURIComponent("Simpli Ecoware inquiry")}`,
    // e.g. "7:00 AM to 10:00 PM (Eastern Time), every day"
    hours: contact.hours,
    location: contact.location
  };
}
