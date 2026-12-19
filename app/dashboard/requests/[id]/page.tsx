"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { slugifyCity } from "@/lib/seo";
import { FormBanner } from "@/components/shared/FormFeedback";
import { RequestForm } from "@/components/requests/RequestForm";
import {
  ArrowLeft,
  Banknote,
  Clock,
  ExternalLink,
  Flag,
  MapPin,
  MessageCircle,
  Pencil,
  Trash2,
  X,
  XCircle,
} from "@/components/ui/icons";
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

interface RequestResponse {
  id: string;
  requestId: string;
  responderId: string;
  propertyId: string | null;
  listingTitle: string;
  listingSlug: string;
  listingCity: string;
  listingPriceText: string;
  propertyType: string | null;
  coverImage: string | null;
  message: string | null;
  createdAt: string;
  unreadCount: number;
  stillMatches: boolean;
  listingRemoved: boolean;
}

interface ThreadMessage {
  id: string;
  responseId: string;
  senderId: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export default function RequestManagePage() {
  const params = useParams<{ id: string }>();
  const requestId = typeof params?.id === "string" ? params.id : "";
  const { user } = useAuth();

  const [mine, setMine] = useState<PropertyRequestPublic[]>([]);
  const [request, setRequest] = useState<PropertyRequestPublic | null>(null);
  const [responses, setResponses] = useState<RequestResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ variant: "success" | "error"; message: string } | null>(null);

  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  // Active thread
  const [threadFor, setThreadFor] = useState<string | null>(null);
  const [messages, setMessages] = useState<ThreadMessage[]>([]);
  const [threadLoading, setThreadLoading] = useState(false);
  const [threadReadOnly, setThreadReadOnly] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  // Report modal
  const [reportTarget, setReportTarget] = useState<{ kind: "response" | "message"; id: string } | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [reportBusy, setReportBusy] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!requestId) return;
    setLoading(true);
    setError(null);
    try {
      const [mineRes, respRes] = await Promise.all([
        api.get<{ requests: PropertyRequestPublic[] }>("/api/my/property-requests/mine"),
        api.get<{ responses: RequestResponse[]; request: { id: string; title: string; status: string; expiresAt: string } }>(
          `/api/my/property-requests/${requestId}/responses`
        ),
      ]);
      if (respRes.error || !respRes.data) throw new Error(respRes.error || "Could not load this request.");
      setResponses(respRes.data.responses || []);
      const own = (mineRes.data?.requests || []).find((r) => r.id === requestId) || null;
      setRequest(own);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load this request.");
    } finally {
      setLoading(false);
    }
  }, [requestId]);

  useEffect(() => {
    void load();
  }, [load]);

  const isOwner = !!request && !!user && request.userId === user.id;
  const effectiveStatus = request ? requestStatusLabel(request).toUpperCase() : "";
  const isOpen = request ? request.status === "OPEN" && new Date(request.expiresAt).getTime() > Date.now() : false;

  async function closeRequest() {
    if (!request || busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const { error: err } = await api.post(`/api/my/property-requests/${request.id}/close`);
      if (err) throw new Error(err);
      setFeedback({ variant: "success", message: "Request closed. It no longer appears on the public site." });
      await load();
    } catch (e) {
      setFeedback({ variant: "error", message: e instanceof Error ? e.message : "Could not close the request." });
    } finally {
      setBusy(false);
    }
  }

  async function withdrawResponse(responseId: string) {
    if (!request || busy) return;
    if (!window.confirm("Withdraw this reply? The requester will no longer see it.")) return;
    setBusy(true);
    setFeedback(null);
    try {
      const { error: err } = await api.delete(`/api/my/property-requests/${request.id}/responses/${responseId}`);
      if (err) throw new Error(err);
      setFeedback({ variant: "success", message: "Reply withdrawn." });
      if (threadFor === responseId) setThreadFor(null);
      await load();
    } catch (e) {
      setFeedback({ variant: "error", message: e instanceof Error ? e.message : "Could not withdraw the reply." });
    } finally {
      setBusy(false);
    }
  }

  async function openThread(responseId: string) {
    setThreadFor(responseId);
    setMessages([]);
    setThreadLoading(true);
    setThreadReadOnly(false);
    setFeedback(null);
    try {
      const { data, error: err } = await api.get<{ messages: ThreadMessage[]; readOnly: boolean }>(
        `/api/my/property-requests/responses/${responseId}/messages`
      );
      if (err || !data) throw new Error(err || "Could not load messages.");
      setMessages(data.messages || []);
      setThreadReadOnly(!!data.readOnly);
    } catch (e) {
      setFeedback({ variant: "error", message: e instanceof Error ? e.message : "Could not load messages." });
    } finally {
      setThreadLoading(false);
    }
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!threadFor || sending) return;
    const text = draft.trim();
    if (!text) return;
    setSending(true);
    setFeedback(null);
    try {
      const { data, error: err } = await api.post<{ message: ThreadMessage }>(
        `/api/my/property-requests/responses/${threadFor}/messages`,
        { body: text }
      );
      if (err || !data?.message) throw new Error(err || "Could not send the message.");
      setMessages((prev) => [...prev, data.message]);
      setDraft("");
    } catch (e2) {
      setFeedback({ variant: "error", message: e2 instanceof Error ? e2.message : "Could not send the message." });
    } finally {
      setSending(false);
    }
  }

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!reportTarget || reportBusy) return;
    if (reportReason.trim().length < 3) {
      setReportError("Please say briefly why this should be reviewed.");
      return;
    }
    setReportBusy(true);
    setReportError(null);
    try {
      const path =
        reportTarget.kind === "response"
          ? `/api/my/property-requests/responses/${reportTarget.id}/report`
          : `/api/my/property-requests/messages/${reportTarget.id}/report`;
      const { error: err } = await api.post(path, { reason: reportReason.trim() });
      if (err) throw new Error(err);
      setReportTarget(null);
      setReportReason("");
      setFeedback({ variant: "success", message: "Report sent. An admin will review it." });
    } catch (e2) {
      setReportError(e2 instanceof Error ? e2.message : "Could not send the report.");
    } finally {
      setReportBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-40 animate-pulse rounded bg-surface-secondary" />
        <div className="h-48 animate-pulse rounded-xl border border-border bg-surface-secondary" />
        <div className="h-40 animate-pulse rounded-xl border border-border bg-surface-secondary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Link href="/dashboard/requests" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-700 hover:underline">
          <ArrowLeft size={15} /> My requests
        </Link>
        <FormBanner variant="error">{error}</FormBanner>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/dashboard/requests" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-700 hover:underline">
          <ArrowLeft size={15} /> My requests
        </Link>
        {isOwner && isOpen && request && (
          <Link
            href={`/requests/${request.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-700 hover:underline"
          >
            View public page <ExternalLink size={14} />
          </Link>
        )}
      </div>

      {feedback && <FormBanner variant={feedback.variant}>{feedback.message}</FormBanner>}

      {isOwner && request ? (
        editing ? (
          <div className="space-y-3">
            <h1 className="font-heading text-xl font-bold text-text-primary">Edit request</h1>
            <RequestForm
              mode="edit"
              initial={request}
              onSaved={() => { setEditing(false); setFeedback({ variant: "success", message: "Request updated." }); void load(); }}
              onCancel={() => setEditing(false)}
            />
          </div>
        ) : (
          <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusPillClass(effectiveStatus)}`}>
                    {requestStatusLabel(request)}
                  </span>
                  <span className="rounded-md bg-primary-50 px-2 py-0.5 text-[11px] font-semibold text-primary-700">
                    {PROPERTY_TYPE_LABELS[request.propertyType] ?? request.propertyType}
                  </span>
                  <span className="rounded-md bg-accent-50 px-2 py-0.5 text-[11px] font-semibold text-accent-700">
                    {PURPOSE_LABELS[request.listingPurpose] ?? request.listingPurpose}
                  </span>
                  {request.hiddenAt && (
                    <span className="rounded-full border border-error-500/20 bg-error-50 px-2.5 py-0.5 text-[11px] font-semibold text-error-700">
                      Hidden by admin
                    </span>
                  )}
                </div>
                <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight text-text-primary">
                  {request.title}
                </h1>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-text-secondary">
                  <span className="inline-flex items-center gap-1"><MapPin size={14} /> {[request.neighbourhood, request.city].filter(Boolean).join(", ")}</span>
                  <span className="inline-flex items-center gap-1"><Banknote size={14} /> {formatRequestBudget(request)}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock size={14} />
                    {isOpen
                      ? `Expires ${formatRequestDate(request.expiresAt)} (${daysUntil(request.expiresAt)}d left)`
                      : formatRequestDate(request.expiresAt)}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm text-text-secondary">{request.description}</p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                {isOpen && (
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-text-primary hover:bg-surface-secondary"
                  >
                    <Pencil size={14} /> Edit
                  </button>
                )}
                {isOpen && (
                  <button
                    type="button"
                    onClick={() => void closeRequest()}
                    disabled={busy}
                    className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-error hover:bg-error-50 disabled:opacity-50"
                  >
                    <XCircle size={14} /> {busy ? "Closing…" : "Close request"}
                  </button>
                )}
              </div>
            </div>
          </section>
        )
      ) : (
        <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-text-primary">Replies to this request</h1>
          <p className="mt-1 text-sm text-text-secondary">
            These are the listings you replied with. Open a reply to message the requester.
          </p>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="font-heading text-lg font-semibold text-text-primary">
          {isOwner ? `Replies (${responses.length})` : `Your replies (${responses.length})`}
        </h2>

        {responses.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface p-10 text-center">
            <MessageCircle size={26} className="mx-auto mb-2 text-text-secondary" />
            <p className="font-heading text-base font-semibold text-text-primary">
              {isOwner ? "No replies yet" : "You have not replied to this request"}
            </p>
            <p className="mt-1 text-sm text-text-secondary">
              {isOwner
                ? "Owners and agents will reply with matching listings here."
                : "Open the public request page to reply with one of your listings."}
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {responses.map((resp) => {
              const listingHref =
                resp.listingRemoved || !resp.propertyId
                  ? null
                  : resp.propertyType === "LAND"
                  ? `/land/${slugifyCity(resp.listingCity)}/${resp.listingSlug}`
                  : `/properties/${slugifyCity(resp.listingCity)}/${resp.listingSlug}`;
              const isMyReply = user?.id === resp.responderId;
              const threadOpen = threadFor === resp.id;
              return (
                <li key={resp.id} className="rounded-xl border border-border bg-surface p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-heading text-base font-bold text-text-primary">
                          {listingHref ? (
                            <Link href={listingHref} className="hover:text-primary-700 hover:underline">
                              {resp.listingTitle}
                            </Link>
                          ) : (
                            resp.listingTitle
                          )}
                        </h3>
                        {resp.unreadCount > 0 && (
                          <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-white">
                            {resp.unreadCount} new message{resp.unreadCount === 1 ? "" : "s"}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-text-secondary">
                        {resp.listingCity} · {resp.listingPriceText}
                      </p>
                      {resp.message && (
                        <p className="mt-2 whitespace-pre-line rounded-lg bg-surface-secondary px-3 py-2 text-sm text-text-primary">
                          {resp.message}
                        </p>
                      )}
                      {resp.listingRemoved && (
                        <p className="mt-2 rounded-lg border border-warning-500/20 bg-warning-50 px-3 py-2 text-xs font-medium text-warning-700">
                          The listing was removed. This thread is read-only.
                        </p>
                      )}
                      {!resp.listingRemoved && !resp.stillMatches && (
                        <p className="mt-2 rounded-lg border border-warning-500/20 bg-warning-50 px-3 py-2 text-xs font-medium text-warning-700">
                          This listing does not match the current request.
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void openThread(resp.id)}
                        className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-text-primary hover:bg-surface-secondary"
                      >
                        <MessageCircle size={14} /> {threadOpen ? "Messages" : "Messages"}
                      </button>
                      {isMyReply && (
                        <button
                          type="button"
                          onClick={() => void withdrawResponse(resp.id)}
                          disabled={busy}
                          className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-error hover:bg-error-50 disabled:opacity-50"
                        >
                          <Trash2 size={14} /> Withdraw
                        </button>
                      )}
                      {isOwner && !isMyReply && (
                        <button
                          type="button"
                          onClick={() => { setReportTarget({ kind: "response", id: resp.id }); setReportReason(""); setReportError(null); }}
                          className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-text-secondary hover:bg-surface-secondary"
                        >
                          <Flag size={14} /> Report
                        </button>
                      )}
                    </div>
                  </div>

                  {threadOpen && (
                    <div className="mt-4 border-t border-border pt-4">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <h4 className="font-heading text-sm font-semibold text-text-primary">
                          Messages with {isOwner ? "the responder" : "the requester"}
                        </h4>
                        <button
                          type="button"
                          onClick={() => setThreadFor(null)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-text-secondary hover:text-text-primary"
                        >
                          <X size={14} /> Close
                        </button>
                      </div>

                      {threadLoading ? (
                        <p className="text-sm text-text-secondary">Loading messages…</p>
                      ) : messages.length === 0 ? (
                        <p className="text-sm text-text-secondary">No messages yet. Start the conversation below.</p>
                      ) : (
                        <ul className="max-h-80 space-y-2 overflow-y-auto">
                          {messages.map((m) => {
                            const mine = m.senderId === user?.id;
                            return (
                              <li key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                                <div className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${mine ? "bg-primary-600 text-white" : "bg-surface-secondary text-text-primary"}`}>
                                  <p className="whitespace-pre-line">{m.body}</p>
                                  <p className={`mt-1 text-[10px] ${mine ? "text-white/75" : "text-text-secondary"}`}>
                                    {new Date(m.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                                  </p>
                                  {!mine && (
                                    <button
                                      type="button"
                                      onClick={() => { setReportTarget({ kind: "message", id: m.id }); setReportReason(""); setReportError(null); }}
                                      className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-error hover:underline"
                                    >
                                      <Flag size={11} /> Report
                                    </button>
                                  )}
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}

                      {threadReadOnly ? (
                        <p className="mt-3 rounded-lg border border-border bg-surface-secondary px-3 py-2 text-xs text-text-secondary">
                          This thread is read-only because the request is closed or the listing was removed.
                        </p>
                      ) : (
                        <form onSubmit={sendMessage} className="mt-3 flex items-end gap-2">
                          <label className="flex-1">
                            <span className="sr-only">Message</span>
                            <textarea
                              value={draft}
                              onChange={(e) => setDraft(e.target.value)}
                              rows={2}
                              maxLength={2000}
                              placeholder="Write a message…"
                              className="min-h-touch w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text-primary focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
                            />
                          </label>
                          <button
                            type="submit"
                            disabled={sending || !draft.trim()}
                            className="touch-target rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {sending ? "Sending…" : "Send"}
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {reportTarget && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Report content">
          <button
            type="button"
            aria-label="Close report dialog"
            className="absolute inset-0 cursor-default bg-black/40"
            onClick={() => setReportTarget(null)}
          />
          <form onSubmit={submitReport} className="relative w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-xl">
            <h2 className="font-heading text-lg font-semibold text-text-primary">
              Report {reportTarget.kind === "message" ? "message" : "reply"}
            </h2>
            {reportError && <div className="mt-3"><FormBanner variant="error">{reportError}</FormBanner></div>}
            <textarea
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              rows={4}
              maxLength={500}
              placeholder="Why should an admin review this?"
              className="mt-3 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text-primary focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="touch-target rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reportBusy}
                className="touch-target rounded-lg bg-error-600 px-4 py-2 text-sm font-semibold text-white hover:bg-error-700 disabled:opacity-50"
              >
                {reportBusy ? "Sending…" : "Submit report"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
