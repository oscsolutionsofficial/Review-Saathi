/** Customer-facing names for the feature keys stored with each plan. */
const FEATURE_LABELS: Record<string, string> = {
  qr: "Review QR code",
  basic_reports: "Ratings and scan reports",
  languages: "Multiple review languages",
  private_feedback: "Private feedback from customers",
  detailed_dashboard: "Detailed rating dashboard",
  multiple_locations: "Separate QR for each location",
  priority_support: "Priority WhatsApp support",
};

export function planFeatureLabels(features: Record<string, boolean> | null) {
  return Object.entries(FEATURE_LABELS).filter(([key]) => features?.[key]).map(([, label]) => label);
}
