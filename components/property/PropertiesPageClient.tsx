"use client"

import { useEffect, useMemo, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { PropertyGrid } from "./PropertyGrid"
import { PropertyFilters } from "./PropertyFilters"
import { FilterPanel } from "./FilterPanel"
import { AdvisoryBanner } from "@/components/browse/AdvisoryBanner"
import { BrowseSkeleton } from "@/components/browse/BrowseSkeleton"
import type { Hotspot } from "@/components/browse/HotspotPills"
import {
  ResultsHeader,
  type CatalogLayout,
  type CatalogSortKey,
} from "@/components/browse/ResultsHeader"
import { Pagination } from "@/components/shared/Pagination"
import { fetchCityCounts } from "@/lib/cities-client"
import { slugifyCity } from "@/lib/seo"
import { catalogSortToApi, parseCatalogSort } from "./catalog-sort"

interface Prop {
  id: string; slug: string; title: string; price: number | null; currency: string;
  propertyType: string; listingPurpose: string | null;
  city: string; region: string; bedrooms: number | null;
  bathrooms: number | null; area: number | null; images: unknown;
  coverImage?: string | null;
  isFeatured: boolean; createdAt: Date | string;
  hasMultipleUnits?: boolean;
  unitMixDescription?: string | null;
  units?: { price: number | string | null | undefined; listingPurpose?: string | null; bedrooms?: number | string | null }[];
}

interface City { city: string; _count: { city: number } }

function normalizeSearchParams(input: Record<string, string | string[] | undefined>): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {}
  for (const [key, value] of Object.entries(input)) {
    // Duplicate query keys (e.g. ?minArea=&minArea=) arrive as arrays. Keep one
    // non-empty string so we never send an array ("a,b") to the API.
    out[key] = Array.isArray(value) ? value.find((v) => v !== "") ?? "" : value
  }
  return out
}

interface Props {
  searchParams: Record<string, string | string[] | undefined>
  /** Canonical section path — keeps filters, hotspots + pagination inside the section (e.g. "/airbnbs", "/land"). */
  basePath?: string
  /** Section discriminator: PROPERTIES / AIRBNB / LAND. Defaults by basePath when omitted. */
  section?: "PROPERTIES" | "AIRBNB" | "LAND"
}

function catalogTitle(total: number | undefined, section: string, purpose?: string): string {
  const count = total ?? "…"
  if (section === "AIRBNB") {
    return `${count} ${total === 1 ? "Airbnb" : "Airbnbs"} Available`
  }
  if (section === "LAND") {
    return `${count} ${total === 1 ? "Plot" : "Plots"} Available`
  }
  if (purpose === "FOR_SALE") {
    return `${count} ${total === 1 ? "Property" : "Properties"} for Sale`
  }
  if (purpose === "FOR_RENT_LONG_TERM") {
    return `${count} ${total === 1 ? "Property" : "Properties"} for Rent`
  }
  return `${count} ${total === 1 ? "Property" : "Properties"} Available`
}

function catalogSubtitle(section: string, purpose?: string): string {
  if (section === "AIRBNB") {
    return "Verified short-term stays and vacation rentals across Kenya — book by the night."
  }
  if (section === "LAND") {
    return "Verified plots and land for sale across Kenya."
  }
  if (purpose === "FOR_SALE") {
    return "Verified houses and apartments for sale across Kenya."
  }
  if (purpose === "FOR_RENT_LONG_TERM") {
    return "Verified houses and apartments for rent across Kenya."
  }
  return "Verified houses and apartments for sale, rent, and short stays across Kenya."
}

export function PropertiesPageClient({ searchParams, basePath = "/properties", section: sectionProp }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const [data, setData] = useState<{ properties: Prop[]; total: number; page: number; totalPages: number } | null>(null)
  const [cities, setCities] = useState<City[]>([])
  const [error, setError] = useState<string | null>(null)
  const [layout, setLayout] = useState<CatalogLayout>("grid")

  const sp = normalizeSearchParams(searchParams)
  const { city, propertyType, purpose, minPrice, maxPrice, minArea, maxArea, bedrooms, page, search } = sp
  const section = sectionProp ?? (basePath === "/airbnbs" ? "AIRBNB" : basePath === "/land" ? "LAND" : "PROPERTIES")
  const sort: CatalogSortKey = parseCatalogSort(sp.sort)

  useEffect(() => {
    const params = new URLSearchParams()
    if (city) params.set("city", city)
    if (propertyType) params.set("type", propertyType)
    if (purpose) params.set("purpose", purpose)
    if (section) params.set("section", section)
    if (minPrice) params.set("minPrice", minPrice)
    if (maxPrice) params.set("maxPrice", maxPrice)
    if (minArea) params.set("minArea", minArea)
    if (maxArea) params.set("maxArea", maxArea)
    if (bedrooms) params.set("bedrooms", bedrooms)
    if (search) params.set("search", search)
    if (page) params.set("page", page)
    const api = catalogSortToApi(sort)
    params.set("sort", api.sort)
    params.set("order", api.order)
    params.set("limit", "20")
    params.set("featuredFirst", "1")

    setData(null)
    setError(null)
    Promise.all([
      fetch(`/api/properties?${params}`).then(r => { if (!r.ok) throw new Error(`API ${r.status}`); return r.json() }),
      fetchCityCounts(propertyType === "LAND" ? "LAND" : undefined, section, purpose),
    ]).then(([propData, cityCounts]) => {
      setData(propData)
      setCities((cityCounts || []).map((c: { city: string; count: number }) => ({ city: c.city, _count: { city: c.count } })))
    }).catch(e => setError(e.message))
  }, [city, propertyType, purpose, section, minPrice, maxPrice, minArea, maxArea, bedrooms, page, search, sort])

  const hotspots: Hotspot[] = useMemo(() => {
    const top = [...cities].sort((a, b) => b._count.city - a._count.city).slice(0, 5)
    return [
      { label: "All Hubs", href: basePath, active: !city },
      ...top.map((c) => ({
        label: c.city,
        href: basePath === "/properties" ? `/properties/${slugifyCity(c.city)}` : `${basePath}?city=${encodeURIComponent(c.city)}`,
        active: city === c.city,
      })),
    ]
  }, [cities, city, basePath])

  const pushSort = (next: CatalogSortKey) => {
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries(sp)) {
      if (v !== undefined && k !== "page" && k !== "sort") params.set(k, v)
    }
    params.set("sort", next)
    const qs = params.toString()
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  const paginationParams = useMemo(() => {
    const out: Record<string, string | undefined> = { ...sp }
    out.sort = sort
    return out
  }, [searchParams, sort])
  return (
    <div className="bg-surface-secondary/40">
      <section className="mx-auto w-full max-w-content px-4 py-6">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4 xl:col-span-3">
            <FilterPanel>
              <PropertyFilters
                cities={cities}
                selectedCity={city}
                selectedType={propertyType}
                selectedPurpose={purpose}
                minPrice={minPrice}
                maxPrice={maxPrice}
                minArea={minArea}
                maxArea={maxArea}
                bedrooms={bedrooms}
                searchDefault={search}
                hotspots={hotspots}
                basePath={basePath}
              />
            </FilterPanel>
          </div>

          <main className="flex flex-col gap-6 lg:col-span-8 xl:col-span-9">
            <ResultsHeader
              title={catalogTitle(data?.total, section, purpose)}
              subtitle={catalogSubtitle(section, purpose)}
              sort={sort}
              onSortChange={pushSort}
              layout={layout}
              onLayoutChange={setLayout}
            />

            {error ? (
              <div className="rounded-xl border border-error-200 bg-error-50 p-8 text-center" role="alert">
                <p className="font-medium text-error-600">Failed to load properties: {error}</p>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="mt-4 inline-flex min-h-[44px] items-center rounded-lg bg-error-500 px-4 py-2 text-sm font-medium text-white"
                >
                  Retry
                </button>
              </div>
            ) : !data ? (
              <BrowseSkeleton count={8} />
            ) : (
              <>
                <PropertyGrid properties={data.properties} viewToggle={layout} variant="sidebar" />
                <Pagination
                  currentPage={data.page}
                  totalPages={data.totalPages}
                  basePath={basePath}
                  searchParams={paginationParams}
                />
              </>
            )}

            <AdvisoryBanner />
          </main>
        </div>
      </section>
    </div>
  )
}
