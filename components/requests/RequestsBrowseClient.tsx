"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { FormBanner } from "@/components/shared/FormFeedback";
import { Pagination } from "@/components/shared/Pagination";
import {
  Search,
  MapPin,
  Bed,
  Bath,
  Banknote,
  Clock,
  Plus,
  ClipboardList,
  ArrowRight,
} from "@/components/ui/icons";
import {
  REQUEST_PROPERTY_TYPES,
  REQUEST_PURPOSES,
  PROPERTY_TYPE_LABELS,
  PURPOSE_LABELS,
  formatRequestBudget,
  formatPlotSize,
  daysUntil,
  type PropertyRequestPublic,
} from "@/lib/requests";

interface ListResponse {
  requests: PropertyRequestPublic[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

const selectCls =
  "min-h-touch w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text-primary focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15";
const inputCls = selectCls;

export function RequestsBrowseClient() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<PropertyRequestPublic[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [purpose, setPurpose] = useState("");
  const [city, setCity] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [bedrooms, setBedrooms] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (type) params.set("type", type);
      if (purpose) params.set("purpose", purpose);
      if (city.trim()) params.set("city", city.trim());
      if (minPrice.trim()) params.set("minPrice", minPrice.trim());
      if (maxPrice.trim()) params.set("maxPrice", maxPrice.trim());
      if (bedrooms) params.set("bedrooms", bedrooms);
      params.set("page", String(page));
      params.set("limit", "12");
      const { data, error: err } = await api.get<ListResponse>(`/api/property-requests?${params.toString()}`);
      if (err || !data) throw new Error(err || "Could not load requests.");
      setRequests(data.requests);
      setTotal(data.pagination.total);
      setTotalPages(Math.max(1, data.pagination.totalPages));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load requests.");
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, [search, type, purpose, city, minPrice, maxPrice, bedrooms, page]);

  useEffect(() => {
    const t = setTimeout(() => { void load(); }, 200);
    return () => clearTimeout(t);
  }, [load]);

  function resetFilters() {
    setSearch("");
    setType("");
    setPurpose("");
    setCity("");
    setMinPrice("");
    setMaxPrice("");
    setBedrooms("");
    setPage(1);
  }

  const hasFilters = !!(search || type || purpose || city || minPrice || maxPrice || bedrooms);
  const postHref = user?.authMethod === "user" ? "/dashboard/requests/new" : `/auth?return=${encodeURIComponent("/dashboard/requests/new")}`;

  return (
    <div className="mx-auto w-full max-w-content px-4 py-6 sm:py-8">
      <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-heading text-[11px] font-semibold uppercase tracking-widest text-primary-600">
              Wanted on All Property Link
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
              Property Requests
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-secondary">
              See what buyers and tenants are looking for. Owners and agents can reply with a matching listing.
              Each request stays open for 30 days.
            </p>
          </div>
          <Link
            href={postHref}
            className="touch-target inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-600"
          >
            <Plus size={16} />
            Post a request
          </Link>
        </div>

        <div className="mt-5 grid gap-3 border-t border-border pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <label className="relative block sm:col-span-2">
            <span className="sr-only">Search requests</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search title, description, city, neighbourhood…"
              className={`${inputCls} pl-9`}
            />
          </label>
          <select
            value={type}
            onChange={(e) => { setType(e.target.value); setPage(1); }}
            aria-label="Property type"
            className={selectCls}
          >
            <option value="">All property types</option>
            {REQUEST_PROPERTY_TYPES.map((t) => (
              <option key={t} value={t}>{PROPERTY_TYPE_LABELS[t]}</option>
            ))}
          </select>
          <select
            value={purpose}
            onChange={(e) => { setPurpose(e.target.value); setPage(1); }}
            aria-label="Purpose"
            className={selectCls}
          >
            <option value="">Any purpose</option>
            {REQUEST_PURPOSES.map((p) => (
              <option key={p} value={p}>{PURPOSE_LABELS[p]}</option>
            ))}
          </select>
          <input
            type="text"
            value={city}
            onChange={(e) => { setCity(e.target.value); setPage(1); }}
            placeholder="City / town"
            aria-label="City"
            className={inputCls}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              value={minPrice}
              onChange={(e) => { setMinPrice(e.target.value); setPage(1); }}
              placeholder="Min budget"
              aria-label="Minimum budget"
              className={inputCls}
            />
            <input
              type="number"
              min={0}
              value={maxPrice}
              onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
              placeholder="Max budget"
              aria-label="Maximum budget"
              className={inputCls}
            />
          </div>
          <select
            value={bedrooms}
            onChange={(e) => { setBedrooms(e.target.value); setPage(1); }}
            aria-label="Minimum bedrooms"
            className={selectCls}
          >
            <option value="">Any bedrooms</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={String(n)}>{n}+ bedrooms</option>
            ))}
          </select>
          <div className="flex items-end">
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="touch-target w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-text-secondary hover:bg-surface-secondary"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <p className="text-sm text-text-secondary" role="status">
          {loading ? "Loading requests…" : `${total} open request${total === 1 ? "" : "s"}`}
        </p>
      </div>

      {error && <div className="mt-4"><FormBanner variant="error">{error}</FormBanner></div>}

      {loading ? (
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-56 animate-pulse rounded-xl border border-border bg-surface-secondary" />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <div className="mt-4 rounded-xl border border-border bg-surface p-12 text-center">
          <ClipboardList size={30} className="mx-auto mb-3 text-text-secondary" />
          <p className="font-heading text-lg font-semibold text-text-primary">No open requests found</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-text-secondary">
            {hasFilters ? "Try clearing some filters, or post the first request yourself." : "Be the first to post what you are looking for."}
          </p>
          <Link
            href={postHref}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-600"
          >
            <Plus size={16} /> Post a request
          </Link>
        </div>
      ) : (
        <>
          <ul className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {requests.map((r) => {
              const plot = formatPlotSize(r);
              const days = daysUntil(r.expiresAt);
              return (
                <li key={r.id}>
                  <Link
                    href={`/requests/${r.slug}`}
                    className="group flex h-full flex-col rounded-xl border border-border bg-surface p-4 transition-shadow hover:shadow-md"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-primary-50 px-2 py-0.5 text-[11px] font-semibold text-primary-700">
                        {PROPERTY_TYPE_LABELS[r.propertyType] ?? r.propertyType}
                      </span>
                      <span className="rounded-md bg-accent-50 px-2 py-0.5 text-[11px] font-semibold text-accent-700">
                        {PURPOSE_LABELS[r.listingPurpose] ?? r.listingPurpose}
                      </span>
                    </div>
                    <h2 className="mt-2 line-clamp-2 font-heading text-base font-bold text-text-primary group-hover:text-primary-700">
                      {r.title}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-sm text-text-secondary">{r.description}</p>

                    <dl className="mt-3 space-y-1.5 text-sm text-text-secondary">
                      <div className="flex items-center gap-2">
                        <MapPin size={14} className="shrink-0 text-primary-600" />
                        <span>{[r.neighbourhood, r.city].filter(Boolean).join(", ")}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Banknote size={14} className="shrink-0 text-primary-600" />
                        <span className="font-medium text-text-primary">{formatRequestBudget(r)}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        {r.bedrooms != null && (
                          <span className="inline-flex items-center gap-1"><Bed size={14} /> {r.bedrooms}+ bed</span>
                        )}
                        {r.bathrooms != null && (
                          <span className="inline-flex items-center gap-1"><Bath size={14} /> {r.bathrooms}+ bath</span>
                        )}
                        {plot && <span>{plot}+</span>}
                      </div>
                    </dl>

                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3 text-xs text-text-secondary">
                      <span className="inline-flex items-center gap-1">
                        <Clock size={13} />
                        {days === 0 ? "Expires today" : `${days} day${days === 1 ? "" : "s"} left`}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-primary-700">
                        {r.responseCount ?? 0} repl{(r.responseCount ?? 0) === 1 ? "y" : "ies"}
                        <ArrowRight size={13} />
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>

          <Pagination currentPage={page} totalPages={totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
}
