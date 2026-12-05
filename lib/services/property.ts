import { cache } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://api.allpropertylink.co.ke";

export interface PropertyFilters {
  city?: string;
  propertyType?: string;
  purpose?: string;
  section?: "PROPERTIES" | "AIRBNB" | "LAND";
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  query?: string;
  page?: number;
  pageSize?: number;
  agentId?: string;
  unitType?: string;
  hasMultipleUnits?: boolean;
  /** Only listings with an unexpired paid-featured window. */
  featured?: boolean;
  /** Featured listings first, then the normal ordering (browse/search ranking). */
  featuredFirst?: boolean;
  /** When true, tells the backend to apply homepage rotation logic. */
  homepage?: boolean;
  /** Homepage section: FEATURED | PROPERTIES | AIRBNB | LAND */
  homepageSection?: "FEATURED" | "PROPERTIES" | "AIRBNB" | "LAND";
}

export interface PropertyUnit {
  id: string; configuration: string; label?: string | null; floor?: number | null;
  bedrooms: number | null; bathrooms: number | null; area: number | null; areaUnit?: string | null;
  price: number | null; pricePeriod?: string | null; listingPurpose?: string | null;
  features?: string[]; images?: unknown; totalUnits?: number | null; availableUnits?: number | null;
  status?: string | null;
}

export interface PropertyCard {
  id: string; slug: string; title: string; price: number | null; currency: string;
  propertyType: string; listingPurpose: string | null; status?: string;
  city: string; region: string; bedrooms: number | null; bathrooms: number | null;
  area: number | null; plotSize?: number | string | null; plotSizeUnit?: string | null;
  images: unknown; coverImage?: string | null; thumbUrl?: string | null; isFeatured: boolean; createdAt: Date;
  soldAt?: Date | null;
  hasMultipleUnits?: boolean;
  unitMixDescription?: string | null;
  units?: PropertyUnit[];
  /** List-endpoint card projection of the seller (PROPERTY_CARD_SELECT).
   * `totalViews` = SUM(viewCount) across all of the seller's live listings. */
  agent?: {
    id: string; firstName?: string | null; lastName?: string | null;
    avatar?: string | null; phone?: string | null; companyName?: string | null;
    userTypes?: string[] | null; totalViews?: number | null;
  } | null;
}

interface PropertyDetailAgent {
  id: string; firstName: string; lastName: string; phone: string | null; email: string | null;
  avatar: string | null; businessLogo: string | null; companyName: string | null;
  category: string | null; specialties: string[]; website: string | null;
  userTypes: string[] | null; primaryUserType: string | null;
  listingCount?: number | null;
  totalViews?: number | null;
}

export interface PropertyDetail {
  id: string; slug: string; title: string; description: string; price: number | null; currency: string;
  propertyType: string; listingPurpose: string | null; status: string;
  city: string; region: string; country: string;
  bedrooms: number | null; bathrooms: number | null; area: number | null;
  plotSize: number | string | null; plotSizeUnit: string | null;
  latitude: unknown; longitude: unknown; images: unknown; coverImage?: string | null; features: string[];
  isFeatured: boolean; createdAt: Date;
  soldAt?: Date | null;
  hasMultipleUnits?: boolean;
  unitMixDescription?: string | null;
  units?: PropertyUnit[];
  agent: PropertyDetailAgent | null;
}

interface OtherProperty {
  id: string; title: string; slug: string; price: number | null; city: string;
  currency: string; images: unknown; coverImage?: string | null; listingPurpose: string | null;
}

const fetchApi = cache(async <T>(path: string): Promise<T | null> => {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(`${API_BASE}${path}`, {
      next: { revalidate: 60 },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return null;
    return res.json();
  } catch { return null }
});

export const getProperties = cache(async (filters: PropertyFilters = {}): Promise<{
  properties: PropertyCard[];
  total: number; page: number; pageSize: number; totalPages: number;
  cities?: { city: string; count: number }[];
}> => {
  const params = new URLSearchParams();
  if (filters.city) params.set("city", filters.city);
  if (filters.propertyType) params.set("type", filters.propertyType);
  if (filters.purpose) params.set("purpose", filters.purpose);
  if (filters.section) params.set("section", filters.section);
  if (filters.minPrice) params.set("minPrice", String(filters.minPrice));
  if (filters.maxPrice) params.set("maxPrice", String(filters.maxPrice));
  if (filters.bedrooms) params.set("bedrooms", String(filters.bedrooms));
  if (filters.query) params.set("search", filters.query);
  if (filters.page) params.set("page", String(filters.page));
  if (filters.pageSize) params.set("limit", String(filters.pageSize));
  if (filters.agentId) params.set("agentId", filters.agentId);
  if (filters.unitType) params.set("unitType", filters.unitType);
  if (filters.hasMultipleUnits !== undefined) params.set("hasMultipleUnits", filters.hasMultipleUnits ? "1" : "0");
  if (filters.featured) params.set("featured", "1");
  if (filters.featuredFirst) params.set("featuredFirst", "1");
  if (filters.homepage) params.set("homepage", "1");
  if (filters.homepageSection) params.set("section", filters.homepageSection);
  params.set("limit", String(filters.pageSize || 20));

  const data = await fetchApi<{ properties: PropertyCard[]; total: number; page: number; pageSize: number; totalPages: number; cities?: { city: string; count: number }[] }>(`/api/properties?${params}`);
  return data || { properties: [], total: 0, page: 1, pageSize: filters.pageSize || 20, totalPages: 0 };
});

export interface PlatformStats {
  properties: number;
  fundis: number;
  providers: number;
}

/**
 * Site-wide catalogue totals for the homepage social-proof stats.
 * Backed by GET /api/stats, which counts every live listing (all property
 * types/purposes, both service shelves) — not the rotating homepage shelves.
 */
export const getPlatformStats = cache(async (): Promise<PlatformStats> => {
  const data = await fetchApi<PlatformStats>("/api/stats");
  return data || { properties: 0, fundis: 0, providers: 0 };
});

export const getPropertyBySlug = cache(async (slug: string): Promise<PropertyDetail | null> => {
  const data = await fetchApi<{ property: PropertyDetail | null }>(`/api/properties/${encodeURIComponent(slug)}`);
  return data?.property ?? null;
});

/** Sold / rented ("no longer available") archive. Backed by ?archive=1 which the
 * property route resolves to status IN (SOLD, RENTED) behind the
 * listing_lifecycle_filter feature flag. */
export const getArchiveProperties = cache(async (): Promise<{
  properties: PropertyCard[];
  total: number; page: number; pageSize: number; totalPages: number;
}> => {
  const data = await fetchApi<{ properties: PropertyCard[]; total: number; page: number; pageSize: number; totalPages: number }>(
    "/api/properties?archive=1&limit=50"
  );
  return data || { properties: [], total: 0, page: 1, pageSize: 50, totalPages: 0 };
});

export const getOtherPropertiesByAgent = cache(async (agentId: string, currentPropertyId: string): Promise<OtherProperty[]> => {
  const data = await fetchApi<{ properties: OtherProperty[] }>(`/api/properties?agentId=${encodeURIComponent(agentId)}&limit=6`);
  return (data?.properties || []).filter(p => p.id !== currentPropertyId);
});

export const getCities = cache(async (): Promise<{ city: string; _count: { city: number } }[]> => {
  const { cleanCityCounts } = await import("@/lib/cities-client");
  const direct = await fetchApi<{ cities: { city: string; count: number }[] }>("/api/properties/cities");
  const legacy = direct?.cities ? null : await fetchApi<{ cities: { city: string; count: number }[] }>("/api/properties?limit=1");
  return cleanCityCounts((direct ?? legacy)?.cities || []).map(c => ({ city: c.city, _count: { city: c.count } }));
});

type MutateResult<T = undefined> = { success: boolean; error?: string; data?: T };

export async function createProperty(data: Record<string, unknown>): Promise<MutateResult<{ id: string }>> {
  try {
    const { serverFetch } = await import("@/lib/auth-utils");
    const res = await serverFetch("/api/properties", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) return { success: false, error: `API returned ${res.status}` };
    return { success: true, data: await res.json() };
  } catch (e) { return { success: false, error: String(e) }; }
}

export async function updateProperty(id: string, data: Record<string, unknown>): Promise<MutateResult> {
  try {
    const { serverFetch } = await import("@/lib/auth-utils");
    const res = await serverFetch(`/api/properties/${encodeURIComponent(id)}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) return { success: false, error: `API returned ${res.status}` };
    return { success: true };
  } catch (e) { return { success: false, error: String(e) }; }
}

export async function deleteProperty(id: string): Promise<MutateResult> {
  try {
    const { serverFetch } = await import("@/lib/auth-utils");
    const res = await serverFetch(`/api/properties/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) return { success: false, error: `API returned ${res.status}` };
    return { success: true };
  } catch (e) { return { success: false, error: String(e) }; }
}

export async function restoreProperty(id: string): Promise<MutateResult> {
  try {
    const { serverFetch } = await import("@/lib/auth-utils");
    const res = await serverFetch(`/api/properties/${encodeURIComponent(id)}/restore`, {
      method: "POST",
    });
    if (!res.ok) return { success: false, error: `API returned ${res.status}` };
    return { success: true };
  } catch (e) { return { success: false, error: String(e) }; }
}

export async function purgeProperty(id: string, confirmTitle: string): Promise<MutateResult> {
  try {
    const { serverFetch } = await import("@/lib/auth-utils");
    const res = await serverFetch(`/api/properties/${encodeURIComponent(id)}/purge`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmTitle }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      return { success: false, error: (data as { error?: string })?.error || `API returned ${res.status}` };
    }
    return { success: true };
  } catch (e) { return { success: false, error: String(e) }; }
}

export async function approveProperty(id: string, reviewerId: string): Promise<MutateResult> {
  try {
    const { serverFetch } = await import("@/lib/auth-utils");
    const res = await serverFetch(`/api/admin/properties/${encodeURIComponent(id)}/approve`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewerId }),
    });
    if (!res.ok) return { success: false, error: `API returned ${res.status}` };
    return { success: true };
  } catch (e) { return { success: false, error: String(e) }; }
}

export async function rejectProperty(id: string, reason: string, reviewerId: string): Promise<MutateResult> {
  try {
    const { serverFetch } = await import("@/lib/auth-utils");
    const res = await serverFetch(`/api/admin/properties/${encodeURIComponent(id)}/reject`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason, reviewerId }),
    });
    if (!res.ok) return { success: false, error: `API returned ${res.status}` };
    return { success: true };
  } catch (e) { return { success: false, error: String(e) }; }
}

export async function publishProperty(id: string): Promise<MutateResult> {
  try {
    const { serverFetch } = await import("@/lib/auth-utils");
    const res = await serverFetch(`/api/admin/properties/${encodeURIComponent(id)}/publish`, {
      method: "POST",
    });
    if (!res.ok) return { success: false, error: `API returned ${res.status}` };
    return { success: true };
  } catch (e) { return { success: false, error: String(e) }; }
}

export async function markPropertyNoLongerAvailable(id: string): Promise<MutateResult> {
  try {
    const { serverFetch } = await import("@/lib/auth-utils");
    const res = await serverFetch(`/api/properties/${encodeURIComponent(id)}/status`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "NO_LONGER_AVAILABLE" }),
    });
    if (!res.ok) return { success: false, error: `API returned ${res.status}` };
    return { success: true };
  } catch (e) { return { success: false, error: String(e) }; }
}
