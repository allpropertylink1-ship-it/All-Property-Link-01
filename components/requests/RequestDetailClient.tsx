"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { canListProperties } from "@/lib/persona";
import { FormBanner } from "@/components/shared/FormFeedback";
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  Bath,
  Bed,
  CheckCircle,
  Clock,
  Eye,
  Flag,
  MapPin,
  MessageCircle,
  Pencil,
  X,
} from "@/components/ui/icons";
import {
  PROPERTY_TYPE_LABELS,
  PURPOSE_LABELS,
  formatRequestBudget,
  formatPlotSize,
  formatRequestDate,
  daysUntil,
  requestStatusLabel,
  statusPillClass,
  type PropertyRequestPublic,
} from "@/lib/requests";

interface OwnListing {
  id: string;
  title: string;
  city: string;
  price: number | string | null;
  currency: string;
  listingPurpose: string;
  status: string;
  moderationStatus: string;
}

export function RequestDetailClient({ slug }: { slug: string }) {
  const { user, loading: authLoading } = useAuth();
  const [request, setRequest] = useState<PropertyRequestPublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOwner, setIsOwner] = useState(false);

  // Reply form
  const [showReply, setShowReply] = useState(false);
  const [listings, setListings] = useState<OwnListing[]>([]);
  const [listingsLoading, setListingsLoading] = useState(false);
  const [propertyId, setPropertyId] = useState("");
  const [note, setNote] = useState("");
  const [replyError, setReplyError] = useState<string | null>(null);
  const [replySuccess, setReplySuccess] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  // Report form
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportSuccess, setReportSuccess] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await api.get<{ request: PropertyRequestPublic }>(
        `/api/property-requests/${encodeURIComponent(slug)}`
      );
      if (err || !data?.request) throw new Error(err || "Request not found.");
      setRequest(data.request);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the request.");
      setRequest(null);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (authLoading || user?.authMethod !== "user") {
      setIsOwner(false);
      return;
    }
    let active = true;
    api.get<{ requests: PropertyRequestPublic[] }>("/api/my/property-requests/mine").then(({ data }) => {
      if (!active || !data?.requests) return;
      setIsOwner(!!request && data.requests.some((r) => r.id === request.id));
    });
    return () => { active = false; };
  }, [authLoading, user, request]);

  async function openReply() {
    setShowReply(true);
    setReplyError(null);
    setReplySuccess(null);
    if (listings.length > 0) return;
    setListingsLoading(true);
    const { data, error: err } = await api.get<{ properties: OwnListing[] }>("/api/user/properties");
    if (err || !data) {
      setReplyError(err || "Could not load your listings.");
    } else {
      const live = (data.properties || []).filter(
        (p) => p.status === "AVAILABLE" && p.moderationStatus === "APPROVED"
      );
      setListings(live);
    }
    setListingsLoading(false);
  }

  async function submitReply(e: React.FormEvent) {
    e.preventDefault();
    if (!request || sending) return;
    setReplyError(null);
    setReplySuccess(null);
    if (!propertyId) {
      setReplyError("Choose one of your listings.");
      return;
    }
    setSending(true);
    try {
      const { error: err, data } = await api.post<{ response: { id: string } }>(
        `/api/my/property-requests/${request.id}/responses`,
        { propertyId, message: note.trim() || undefined }
      );
      if (err || !data) {
        throw new Error(err || "Could not send your reply.");
      }
      setReplySuccess("Your listing was sent to the requester. Open your requests page to chat.");
      setNote("");
      setPropertyId("");
      setShowReply(false);
      await load();
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : "Could not send your reply.");
    } finally {
      setSending(false);
    }
  }

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!request || reporting) return;
    setReportError(null);
    setReportSuccess(null);
    if (reportReason.trim().length < 3) {
      setReportError("Please say briefly why this request should be reviewed.");
      return;
    }
    setReporting(true);
    try {
      const { error: err } = await api.post(`/api/my/property-requests/${request.id}/report`, {
        reason: reportReason.trim(),
      });
      if (err) throw new Error(err);
      setReportSuccess("Report sent. An admin will review this request.");
      setShowReport(false);
      setReportReason("");
    } catch (err) {
      setReportError(err instanceof Error ? err.message : "Could not send the report.");
    } finally {
      setReporting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-content px-4 py-8">
        <div className="h-8 w-40 animate-pulse rounded bg-surface-secondary" />
        <div className="mt-4 h-80 animate-pulse rounded-xl border border-border bg-surface-secondary" />
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="mx-auto w-full max-w-content px-4 py-16 text-center">
        <AlertCircle size={32} className="mx-auto mb-3 text-error-500" />
        <h1 className="font-heading text-xl font-bold text-text-primary">Request not found</h1>
        <p className="mt-1 text-sm text-text-secondary">{error || "This request is closed, expired or hidden."}</p>
        <Link
          href="/requests"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-600"
        >
          <ArrowLeft size={16} /> Back to requests
        </Link>
      </div>
    );
  }

  const plot = formatPlotSize(request);
  const days = daysUntil(request.expiresAt);
  const status = requestStatusLabel(request);
  const isMember = user?.authMethod === "user";
  const canReply = isMember && !isOwner && canListProperties(user) && user?.kycStatus === "VERIFIED";
  const needsKyc = isMember && !isOwner && canListProperties(user) && user?.kycStatus !== "VERIFIED";

  return (
    <div className="mx-auto w-full max-w-content px-4 py-6 sm:py-8">
      <Link href="/requests" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-700 hover:underline">
        <ArrowLeft size={15} /> All requests
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_340px]">
        <article className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-700">
              {PROPERTY_TYPE_LABELS[request.propertyType] ?? request.propertyType}
            </span>
            <span className="rounded-md bg-accent-50 px-2.5 py-0.5 text-xs font-semibold text-accent-700">
              {PURPOSE_LABELS[request.listingPurpose] ?? request.listingPurpose}
            </span>
            {request.subType && (
              <span className="rounded-md bg-surface-secondary px-2.5 py-0.5 text-xs font-medium text-text-secondary">
                {request.subType}
              </span>
            )}
            <span className={`ml-auto rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusPillClass(request.status)}`}>
              {status}
            </span>
          </div>

          <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            {request.title}
          </h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-text-secondary">
            <MapPin size={15} className="text-primary-600" />
            {[request.neighbourhood, request.city, request.region].filter(Boolean).join(", ")}
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-surface-secondary/50 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">Budget</p>
              <p className="mt-1 flex items-center gap-1.5 font-heading text-base font-bold text-text-primary">
                <Banknote size={16} className="text-primary-600" />
                {formatRequestBudget(request)}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface-secondary/50 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">Expires</p>
              <p className="mt-1 flex items-center gap-1.5 font-heading text-base font-bold text-text-primary">
                <Clock size={16} className="text-primary-600" />
                {formatRequestDate(request.expiresAt)}
                {days !== null && days > 0 && (
                  <span className="text-xs font-normal text-text-secondary">({days} day{days === 1 ? "" : "s"} left)</span>
                )}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-text-secondary">
            {request.bedrooms != null && (
              <span className="inline-flex items-center gap-1.5"><Bed size={16} /> {request.bedrooms}+ bedrooms</span>
            )}
            {request.bathrooms != null && (
              <span className="inline-flex items-center gap-1.5"><Bath size={16} /> {request.bathrooms}+ bathrooms</span>
            )}
            {plot && <span>Plot size: {plot}+</span>}
            <span>{request.responseCount ?? 0} repl{(request.responseCount ?? 0) === 1 ? "y" : "ies"}</span>
            <span className="inline-flex items-center gap-1.5"><Eye size={15} /> {request.viewCount} views</span>
          </div>

          <div className="mt-6 border-t border-border pt-5">
            <h2 className="font-heading text-base font-semibold text-text-primary">Description</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-text-secondary">
              {request.description}
            </p>
          </div>

          {request.features.length > 0 && (
            <div className="mt-5">
              <h2 className="font-heading text-base font-semibold text-text-primary">Features wanted</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {request.features.map((f) => (
                  <span key={f} className="rounded-full border border-border bg-surface-secondary px-3 py-1 text-xs font-medium text-text-primary">
                    {f}
                  </span>
                ))}
              </div>
            </div>
          )}
        </article>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="font-heading text-base font-semibold text-text-primary">Have a matching listing?</h2>

            {replySuccess && <div className="mt-3"><FormBanner variant="success">{replySuccess}</FormBanner></div>}
            {reportSuccess && <div className="mt-3"><FormBanner variant="success">{reportSuccess}</FormBanner></div>}

            {isOwner ? (
              <div className="mt-3 space-y-2">
                <p className="text-sm text-text-secondary">This is your request.</p>
                <Link
                  href={`/dashboard/requests/${request.id}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-600"
                >
                  <Pencil size={15} /> Manage request & replies
                </Link>
              </div>
            ) : !isMember ? (
              <div className="mt-3 space-y-3">
                <p className="text-sm text-text-secondary">
                  Sign in as a property owner or agent to reply with a listing.
                </p>
                <Link
                  href={`/auth?return=${encodeURIComponent(`/requests/${slug}`)}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-600"
                >
                  Sign in to reply
                </Link>
              </div>
            ) : canReply ? (
              <div className="mt-3 space-y-3">
                <p className="text-sm text-text-secondary">
                  Pick one of your live listings. It must match the type, purpose, city and budget.
                </p>
                {!showReply ? (
                  <button
                    type="button"
                    onClick={() => void openReply()}
                    className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-600"
                  >
                    <MessageCircle size={16} /> Reply with a listing
                  </button>
                ) : (
                  <form onSubmit={submitReply} className="space-y-3">
                    {replyError && <FormBanner variant="error">{replyError}</FormBanner>}
                    {listingsLoading ? (
                      <p className="text-sm text-text-secondary">Loading your listings…</p>
                    ) : listings.length === 0 ? (
                      <p className="text-sm text-text-secondary">
                        You have no live approved listings. Add one first from your dashboard, then come back.
                      </p>
                    ) : (
                      <label className="block">
                        <span className="mb-1 block text-sm font-medium text-text-primary">Your listing</span>
                        <select
                          value={propertyId}
                          onChange={(e) => setPropertyId(e.target.value)}
                          className="min-h-touch w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text-primary focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
                        >
                          <option value="">Choose a listing…</option>
                          {listings.map((l) => (
                            <option key={l.id} value={l.id}>
                              {l.title} — {l.city}
                              {l.price != null ? ` — ${l.currency || "KES"} ${Number(l.price).toLocaleString("en-KE")}` : ""}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    <label className="block">
                      <span className="mb-1 block text-sm font-medium text-text-primary">Message (optional)</span>
                      <textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        rows={3}
                        maxLength={500}
                        placeholder="Tell the requester why this listing fits."
                        className="min-h-touch w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text-primary focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
                      />
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={sending || listings.length === 0}
                        className="touch-target rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {sending ? "Sending…" : "Send reply"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowReply(false)}
                        className="touch-target rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-secondary"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ) : needsKyc ? (
              <div className="mt-3 space-y-2">
                <p className="text-sm text-text-secondary">
                  Verify your account (KYC) to reply with your listings.
                </p>
                <Link
                  href="/dashboard/kyc"
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface-secondary"
                >
                  Complete KYC
                </Link>
              </div>
            ) : (
              <p className="mt-3 text-sm text-text-secondary">
                Only property owners and agents can reply to requests. You can still browse and report requests.
              </p>
            )}
          </section>

          {isMember && !isOwner && (
            <section className="rounded-2xl border border-border bg-surface p-5">
              {!showReport ? (
                <button
                  type="button"
                  onClick={() => { setShowReport(true); setReportError(null); }}
                  className="inline-flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-error-600"
                >
                  <Flag size={15} /> Report this request
                </button>
              ) : (
                <form onSubmit={submitReport} className="space-y-3">
                  <h2 className="font-heading text-sm font-semibold text-text-primary">Report request</h2>
                  {reportError && <FormBanner variant="error">{reportError}</FormBanner>}
                  <textarea
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    rows={3}
                    maxLength={500}
                    placeholder="Why should an admin review this request?"
                    className="min-h-touch w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text-primary focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={reporting}
                      className="touch-target rounded-lg bg-error-600 px-4 py-2 text-sm font-semibold text-white hover:bg-error-700 disabled:opacity-50"
                    >
                      {reporting ? "Sending…" : "Submit report"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowReport(false)}
                      className="touch-target rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-secondary"
                    >
                      <X size={15} />
                    </button>
                  </div>
                </form>
              )}
            </section>
          )}

          <section className="rounded-2xl border border-border bg-surface p-5 text-xs leading-relaxed text-text-secondary">
            <p className="flex items-start gap-2">
              <CheckCircle size={15} className="mt-0.5 shrink-0 text-success-600" />
              Replies go to the requester only. Contact details are hidden until you choose to share them in a reply.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
