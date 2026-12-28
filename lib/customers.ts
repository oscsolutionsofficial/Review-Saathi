export type Customer = { name: string; type?: string; areas: string[] };

/**
 * Businesses shown on the homepage. Add one only after its owner has agreed.
 * All of them are in Kota, Rajasthan; `areas` has one entry per outlet.
 */
export const CUSTOMERS: Customer[] = [
  { name: "CFK Cake N More", type: "Cake shop", areas: ["Rangbari", "Station", "TVS Circle", "Borkhera", "Dadabari", "Talwandi"] },
  { name: "PhysiosFirst Physiotherapy Clinic", type: "Physiotherapy clinic", areas: ["Kota"] },
  { name: "Cafe Tasteio", type: "Cafe", areas: ["Talwandi"] },
  { name: "Tatva the Cafe and Restaurant", type: "Cafe and restaurant", areas: ["Shrinath Puram"] },
  { name: "AARKA The Bake House", type: "Bakery", areas: ["Borkhera"] },
  { name: "Solar Technocrats", type: "Solar company", areas: ["Kota"] },
  { name: "Naman Dental Clinic", type: "Dental clinic", areas: ["Kota"] },
  { name: "Digitee World", areas: ["Kota"] },
  { name: "Solanki Aata Chakki", type: "Flour mill", areas: ["Kota"] },
];
