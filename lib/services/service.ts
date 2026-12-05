import { cache } from "react"

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://api.allpropertylink.co.ke";

export interface ServiceFilters {
  category?: string;
  city?: string;
  search?: string;
  page?: string;
  limit?: string;
  type?: string;
  /** When true, tells the backend to apply homepage rotation logic. */
  homepage?: boolean;
  /** Homepage section: PROVIDER | FUNDI */
  homepageSection?: "PROVIDER" | "FUNDI";
}

export interface ServiceCategory {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  description: string | null;
  type: "FUNDI" | "SERVICE_PROVIDER" | "BOTH";
  parentId: string | null;
  children: ServiceCategory[];
  _count?: { serviceListings: number };
}

export interface ServiceListingUser {
  firstName: string;
  lastName: string;
  companyName: string | null;
  businessLogo: string | null;
  phone: string | null;
  email: string | null;
  specialties: string[];
  website: string | null;
  kycStatus?: string | null;
}

export interface ServiceListingCard {
  id: string;
  userId: string;
  categoryId: string;
  title: string;
  description: string;
  price: string | null;
  currency: string;
  pricePeriod: string;
  location: string | null;
  city: string | null;
  region: string | null;
  images: unknown;
  viewCount: number;
  createdAt: string;
  tags?: string[];
  user: (ServiceListingUser & { userTypes?: string[] | null }) | null;
  category: { id: string; name: string; slug: string; icon: string | null; type?: string | null } | null;
}

export interface ServiceListingsResponse {
  services: ServiceListingCard[];
  total: number;
  page: number;
  totalPages: number;
}

export interface ServiceDetailUser {
  id: string;
  firstName: string;
  lastName: string;
  companyName: string | null;
  businessLogo: string | null;
  phone: string | null;
  email: string | null;
  specialties: string[];
  website: string | null;
  kycStatus?: string | null;
}
export interface ServiceDetail {
  id: string;
  title: string;
  description: string;
  price: string | null;
  currency: string;
  pricePeriod: string;
  location: string | null;
  city: string | null;
  region: string | null;
  images: unknown;
  viewCount: number;
  createdAt: string;
  user: ServiceDetailUser | null;
  category: { id: string; name: string; slug: string; icon: string | null; description: string | null } | null;
  categories?: { id: string; name: string; slug: string }[];
  shelfPrices?: { categoryId: string; price: number }[] | null;
  coverImage?: string | null;
  avgRating: number | null;
  reviewCount: number;
  isKycVerified?: boolean | null;
  contactGated?: boolean | null;
}

export interface ServiceReview {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  user: { firstName: string; lastName: string } | null;
}

export interface ServiceReviewsResponse {
  reviews: ServiceReview[];
  total: number;
}

export const getServiceListings = cache(async (filters: ServiceFilters = {}): Promise<ServiceListingsResponse> => {
  const params = new URLSearchParams();
  if (filters.category) params.set("category", filters.category);
  if (filters.city) params.set("city", filters.city);
  if (filters.search) params.set("search", filters.search);
  if (filters.page) params.set("page", filters.page);
  if (filters.limit) params.set("limit", filters.limit);
  if (filters.type) params.set("type", filters.type);
  if (filters.homepage) params.set("homepage", "1");
  if (filters.homepageSection) params.set("section", filters.homepageSection);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  const endpoint = `/api/services?${params}`;
  try {
    const res = await fetch(`${API_BASE}/api/services?${params}`, {
      next: { revalidate: 60 },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) {
      console.error(`[getServiceListings] ${endpoint} failed with status ${res.status}`);
      return { services: [], total: 0, page: 1, totalPages: 0 };
    }
    return res.json();
  } catch (e) {
    clearTimeout(timeout);
    console.error(`[getServiceListings] ${endpoint} aborted/failed`, e);
    return { services: [], total: 0, page: 1, totalPages: 0 };
  }
})

export const getServiceCategories = cache(async (): Promise<ServiceCategory[]> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  const endpoint = `/api/services/categories`;
  try {
    const res = await fetch(`${API_BASE}/api/services/categories`, {
      next: { revalidate: 300 },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) {
      console.error(`[getServiceCategories] ${endpoint} failed with status ${res.status}`);
      return [];
    }
    const data = await res.json();
    return (data.categories || []) as ServiceCategory[];
  } catch (e) {
    clearTimeout(timeout);
    console.error(`[getServiceCategories] ${endpoint} aborted/failed`, e);
    return [];
  }
})

export const getServiceById = cache(async (id: string): Promise<ServiceDetail | null> => {  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  const endpoint = `/api/services/${encodeURIComponent(id)}`;
  try {
    const res = await fetch(
      `${API_BASE}/api/services/${encodeURIComponent(id)}`,
      { next: { revalidate: 60 }, signal: controller.signal },
    );
    clearTimeout(timeout);
    if (!res.ok) {
      console.error(`[getServiceById] ${endpoint} failed with status ${res.status}`);
      return null;
    }
    const data = await res.json();
    return (data.service || null) as ServiceDetail | null;
  } catch (e) {
    clearTimeout(timeout);
    console.error(`[getServiceById] ${endpoint} aborted/failed`, e);
    return null;
  }
})

export const getServiceReviews = cache(async (targetId: string): Promise<ServiceReviewsResponse> => {  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  const endpoint = `/api/reviews/SERVICE_LISTING/${encodeURIComponent(targetId)}`;
  try {
    const res = await fetch(
      `${API_BASE}/api/reviews/SERVICE_LISTING/${encodeURIComponent(targetId)}`,
      { next: { revalidate: 30 }, signal: controller.signal },
    );
    clearTimeout(timeout);
    if (!res.ok) {
      console.error(`[getServiceReviews] ${endpoint} failed with status ${res.status}`);
      return { reviews: [], total: 0 };
    }
    return res.json();
  } catch (e) {
    clearTimeout(timeout);
    console.error(`[getServiceReviews] ${endpoint} aborted/failed`, e);
    return { reviews: [], total: 0 };
  }
})

type MutateResult = { success: boolean; error?: string };

async function mutateService(id: string, action: "delete" | "restore" | "purge", body?: Record<string, unknown>): Promise<MutateResult> {
  try {
    const { serverFetch } = await import("@/lib/auth-utils");
    const suffix = action === "delete" ? "" : `/${action}`;
    const res = await serverFetch(`/api/services/${encodeURIComponent(id)}${suffix}`, {
      method: action === "delete" ? "DELETE" : "POST",
      ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      return { success: false, error: (data as { error?: string })?.error || `API returned ${res.status}` };
    }
    return { success: true };
  } catch (e) { return { success: false, error: String(e) }; }
}

export async function deleteService(id: string): Promise<MutateResult> {
  return mutateService(id, "delete");
}

export async function restoreService(id: string): Promise<MutateResult> {
  return mutateService(id, "restore");
}

export async function purgeService(id: string, confirmTitle: string): Promise<MutateResult> {
  return mutateService(id, "purge", { confirmTitle });
}
