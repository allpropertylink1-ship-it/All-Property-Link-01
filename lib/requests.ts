export const REQUEST_PROPERTY_TYPES = ["APARTMENT", "HOUSE", "LAND", "COMMERCIAL"] as const;
export const REQUEST_PURPOSES = ["FOR_SALE", "FOR_RENT_LONG_TERM", "FOR_RENT_SHORT_TERM"] as const;
export const REQUEST_PRICE_PERIODS = ["TOTAL", "PER_MONTH", "PER_NIGHT", "PER_WEEK", "PER_SQM"] as const;
export const REQUEST_PLOT_UNITS = ["SQFT", "SQM", "ACRE", "HECTARE"] as const;

export const PROPERTY_TYPE_LABELS: Record<string, string> = {
  APARTMENT: "Apartment",
  HOUSE: "House",
  LAND: "Land",
  COMMERCIAL: "Commercial",
};

export const PURPOSE_LABELS: Record<string, string> = {
  FOR_SALE: "For sale",
  FOR_RENT_LONG_TERM: "For rent (long term)",
  FOR_RENT_SHORT_TERM: "Short stay",
};

export const PRICE_PERIOD_LABELS: Record<string, string> = {
  TOTAL: "",
  PER_MONTH: "per month",
  PER_NIGHT: "per night",
  PER_WEEK: "per week",
  PER_SQM: "per sqm",
};

export const PLOT_UNIT_LABELS: Record<string, string> = {
  SQFT: "sq ft",
  SQM: "sq m",
  ACRE: "acres",
  HECTARE: "hectares",
};

export const MATCH_FIELD_LABELS: Record<string, string> = {
  type: "property type",
  purpose: "purpose",
  period: "price period",
  price: "budget",
  city: "city",
  neighbourhood: "neighbourhood",
  bedrooms: "bedrooms",
  bathrooms: "bathrooms",
  size: "plot size",
  currency: "currency",
};

export interface PropertyRequestPublic {
  id: string;
  slug: string;
  title: string;
  description: string;
  propertyType: string;
  listingPurpose: string;
  subType?: string | null;
  pricePeriod: string;
  minPrice: number | string | null;
  maxPrice: number | string | null;
  currency: string;
  city: string;
  region?: string | null;
  neighbourhood?: string | null;
  country: string;
  bedrooms: number | null;
  bathrooms: number | null;
  plotSize: number | string | null;
  plotSizeUnit: string;
  features: string[];
  status: string;
  expiresAt: string;
  closedAt?: string | null;
  hiddenAt?: string | null;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
  responseCount?: number;
  userId?: string;
  notifyEmail?: boolean;
  notifySms?: boolean;
  notifyWhatsApp?: boolean;
}

function toNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function formatRequestBudget(req: Pick<PropertyRequestPublic, "minPrice" | "maxPrice" | "currency" | "pricePeriod">): string {
  const min = toNumber(req.minPrice);
  const max = toNumber(req.maxPrice);
  const cur = (req.currency || "KES").toUpperCase();
  const period = PRICE_PERIOD_LABELS[req.pricePeriod] ?? "";
  const fmt = (n: number) => n.toLocaleString("en-KE");
  let text = "";
  if (min !== null && max !== null) text = `${cur} ${fmt(min)} – ${fmt(max)}`;
  else if (min !== null) text = `From ${cur} ${fmt(min)}`;
  else if (max !== null) text = `Up to ${cur} ${fmt(max)}`;
  else text = "Budget open";
  return period ? `${text} ${period}` : text;
}

export function formatRequestDate(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function daysUntil(value: string | null | undefined): number | null {
  if (!value) return null;
  const d = new Date(value).getTime();
  if (Number.isNaN(d)) return null;
  return Math.max(0, Math.ceil((d - Date.now()) / (24 * 60 * 60 * 1000)));
}

export function formatPlotSize(req: Pick<PropertyRequestPublic, "plotSize" | "plotSizeUnit">): string | null {
  const size = toNumber(req.plotSize);
  if (size === null) return null;
  const unit = PLOT_UNIT_LABELS[req.plotSizeUnit] ?? req.plotSizeUnit.toLowerCase();
  return `${size.toLocaleString("en-KE")} ${unit}`;
}

export function requestStatusLabel(req: Pick<PropertyRequestPublic, "status" | "expiresAt">): string {
  if (req.status === "OPEN" && new Date(req.expiresAt).getTime() <= Date.now()) return "Expired";
  if (req.status === "OPEN") return "Open";
  if (req.status === "CLOSED") return "Closed";
  return "Expired";
}

export function statusPillClass(status: string): string {
  const s = status.toUpperCase();
  if (s === "OPEN") return "bg-success-50 text-success-700 border-success-500/20";
  if (s === "CLOSED") return "bg-surface-secondary text-text-secondary border-border";
  return "bg-warning-50 text-warning-700 border-warning-500/20";
}
