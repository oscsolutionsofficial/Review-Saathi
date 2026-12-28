export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://reviewsaathiv1.vercel.app").replace(/\/$/, "");
export const CONTACT_EMAIL = "oscsolutions.official@gmail.com";
export function whatsappUrl(message: string) {
  return `https://wa.me/919506779393?text=${encodeURIComponent(message)}`;
}
export const WHATSAPP_URL = whatsappUrl("Hello Review Saathi, I want to know more about your Google review QR code.");

export const SHARE_IMAGES = [{ url: "/share-image.jpg", width: 1200, height: 630, alt: "A cafe owner beside a review QR code stand and a phone showing the Review Saathi review page" }];
