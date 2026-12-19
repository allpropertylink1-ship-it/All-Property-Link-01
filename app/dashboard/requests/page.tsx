"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api-client";
import { FormBanner } from "@/components/shared/FormFeedback";
import { ClipboardList, Plus, Clock, MapPin, Banknote, ArrowRight, Pencil, XCircle } from "@/components/ui/icons";
import {
  PROPERTY_TYPE_LABELS,
  PURPOSE_LABELS,
  formatRequestBudget,
  formatRequestDate,
  daysUntil,
  requestStatusLabel,
  statusPillClass,
  type PropertyRequestPublic,
} from "@/lib/requests";

export default function MyRequestsPage() {
  const [requests, setRequests] = useState<PropertyRequestPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ variant: "success" | "error"; message: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await api.get<{ requests: PropertyRequestPublic[] }>(
        "/api/my/property-requests/mine"
      );
      if (err || !data) throw new Error(err || "Could not load your requests.");
      setRequests(data.requests);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function closeRequest(id: string) {
    if (busyId) return;
    setBusyId(id);
    setFeedback(null);
    try {
      const { error: err } = await api.post(`/api/my/property-requests/${id}/close`);
      if (err) throw new Error(err);
      setFeedback({ variant: "success", message: "Request closed. It no longer appears on the public site." });
      await load();
    } catch (e) {
      setFeedback({ variant: "error", message: e instanceof Error ? e.message : "Could not close the request." });
    } finally {
      setBusyId(null);
    }
  }

  const openCount = requests.filter(
    (r) => r.status === "OPEN" && new Date(r.expiresAt).getTime() > Date.now()
  ).length;

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-heading text-[11px] font-semibold uppercase tracking-widest text-text-secondary">
              Wanted
            </p>
            <h1 className="mt-1 font-heading text-2xl font-bold tracking-tight text-text-primary">
              My Property Requests
            </h1>
            <p className="mt-1 max-w-xl text-sm text-text-secondary">
              Post what you are looking for. Matching listings from owners and agents will be sent to you.
              You can have up to 3 open requests at a time, each open for 30 days.
            </p>
          </div>
          <Link
            href="/dashboard/requests/new"
            className="touch-target inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-600"
          >
            <Plus size={16} /> Post a request
          </Link>
        </div>
        {!loading && (
          <p className="mt-3 text-xs text-text-secondary" role="status">
            {openCount} of 3 open request{openCount === 1 ? "" : "s"} used
          </p>
        )}
      </section>

      {feedback && <FormBanner variant={feedback.variant}>{feedback.message}</FormBanner>}
      {error && <FormBanner variant="error">{error}</FormBanner>}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl border border-border bg-surface-secondary" />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface p-12 text-center">
          <ClipboardList size={28} className="mx-auto mb-3 text-text-secondary" />
          <p className="font-heading text-base font-semibold text-text-primary">No requests yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-text-secondary">
            Post a request and let owners and agents send you matching listings.
          </p>
          <Link
            href="/dashboard/requests/new"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-600"
          >
            <Plus size={16} /> Post a request
          </Link>
        </div>
      ) : (
        <ul className="space-y-3" aria-label="My property requests">
          {requests.map((r) => {
            const status = requestStatusLabel(r).toUpperCase();
            const days = daysUntil(r.expiresAt);
            const isOpen = r.status === "OPEN" && new Date(r.expiresAt).getTime() > Date.now();
            return (
              <li key={r.id} className="rounded-xl border border-border bg-surface p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusPillClass(status)}`}>
                        {requestStatusLabel(r)}
                      </span>
                      <span className="rounded-md bg-primary-50 px-2 py-0.5 text-[11px] font-semibold text-primary-700">
                        {PROPERTY_TYPE_LABELS[r.propertyType] ?? r.propertyType}
                      </span>
                      <span className="rounded-md bg-accent-50 px-2 py-0.5 text-[11px] font-semibold text-accent-700">
                        {PURPOSE_LABELS[r.listingPurpose] ?? r.listingPurpose}
                      </span>
                      {r.hiddenAt && (
                        <span className="rounded-full border border-error-500/20 bg-error-50 px-2.5 py-0.5 text-[11px] font-semibold text-error-700">
                          Hidden by admin
                        </span>
                      )}
                    </div>
                    <h2 className="mt-2 font-heading text-base font-bold text-text-primary">{r.title}</h2>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-text-secondary">
                      <span className="inline-flex items-center gap-1"><MapPin size={14} /> {[r.neighbourhood, r.city].filter(Boolean).join(", ")}</span>
                      <span className="inline-flex items-center gap-1"><Banknote size={14} /> {formatRequestBudget(r)}</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={14} />
                        {isOpen ? (days === 0 ? "Expires today" : `Expires ${formatRequestDate(r.expiresAt)} (${days}d left)`) : formatRequestDate(r.expiresAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-text-secondary">
                      {r.responseCount ?? 0} repl{(r.responseCount ?? 0) === 1 ? "y" : "ies"}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Link
                      href={`/dashboard/requests/${r.id}`}
                      className="touch-target inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary-600"
                    >
                      Manage <ArrowRight size={14} />
                    </Link>
                    {isOpen && (
                      <Link
                        href={`/requests/${r.slug}`}
                        className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-text-primary hover:bg-surface-secondary"
                      >
                        <Pencil size={14} /> Public page
                      </Link>
                    )}
                    {isOpen && (
                      <button
                        type="button"
                        onClick={() => void closeRequest(r.id)}
                        disabled={busyId === r.id}
                        className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-error hover:bg-error-50 disabled:opacity-50"
                      >
                        <XCircle size={14} /> {busyId === r.id ? "Closing…" : "Close"}
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
