"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useAuth } from "@/lib/auth-context"
import { api } from "@/lib/api-client"
import { FormBanner } from "@/components/shared/FormFeedback"
import { Building2, ArrowRight, Banknote, Bell, Check } from "@/components/ui/icons"

interface TenantAccount {
  id: string
  moveInDate: string | null
  isActive: boolean
  notes: string | null
  propertyUnit: {
    id: string
    label: string | null
    configuration: string
    property: { title: string; city: string | null; region: string | null; address: string | null }
  }
}

interface MyLease {
  id: string
  startDate: string
  endDate: string | null
  monthlyRent: string | number | null
  depositAmount: string | number | null
  rentDueDay: number | null
  escalationRate: string | number | null
  escalationNoticeDays: number
  nextRentReviewDate: string | null
  status: string
}

interface PaymentRow {
  id: string
  type: string
  amount: string | number
  currency: string
  dueDate: string | null
  paidDate: string | null
  status: string
  description: string | null
}

interface RequestRow {
  id: string
  title: string
  description: string
  status: string
  priority: string
  ownerNote: string | null
  createdAt: string
}

interface AnnouncementRow {
  id: string
  title: string
  message: string
  createdAt: string
  readBy: string[] | null
}

interface DocumentRow {
  id: string
  name: string
  url: string
  type: string
  createdAt: string
}

interface InspectionRow {
  id: string
  type: string
  inspectedAt: string | null
  notes: string | null
  items: { id: string; name: string; condition: string; repairCost: string | number | null }[]
}

interface NoticeRow {
  id: string
  requestedMoveOutDate: string
  reason: string | null
  status: string
  createdAt: string
}

const money = (v: string | number | null) =>
  v === null || v === undefined ? "—" : `KES ${Number(v).toLocaleString()}`
const day = (v: string | null) => (v ? new Date(v).toLocaleDateString() : "—")

const statusTone: Record<string, string> = {
  PAID: "bg-green-50 text-green-700",
  PENDING: "bg-amber-50 text-amber-700",
  LATE: "bg-red-50 text-red-700",
  PARTIAL: "bg-blue-50 text-blue-700",
  OPEN: "bg-amber-50 text-amber-700",
  IN_PROGRESS: "bg-blue-50 text-blue-700",
  RESOLVED: "bg-green-50 text-green-700",
  CLOSED: "bg-surface-secondary text-text-secondary",
}

export default function MyUnitPage() {
  const { user, loading: authLoading } = useAuth()
  const [tenant, setTenant] = useState<TenantAccount | null>(null)
  const [lease, setLease] = useState<MyLease | null>(null)
  const [payments, setPayments] = useState<PaymentRow[]>([])
  const [requests, setRequests] = useState<RequestRow[]>([])
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([])
  const [documents, setDocuments] = useState<DocumentRow[]>([])
  const [notices, setNotices] = useState<NoticeRow[]>([])
  const [inspections, setInspections] = useState<InspectionRow[]>([])
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ variant: "error" | "success"; message: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const [requestTitle, setRequestTitle] = useState("")
  const [requestBody, setRequestBody] = useState("")
  const [requestPriority, setRequestPriority] = useState("MEDIUM")
  const [moveOutDate, setMoveOutDate] = useState("")
  const [moveOutReason, setMoveOutReason] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    const [t, l, p, m, a, d, v, i] = await Promise.all([
      api.get<{ tenant: TenantAccount }>("/api/tenants/me"),
      api.get<{ leases: MyLease[] }>("/api/leases"),
      api.get<{ payments: PaymentRow[] }>("/api/payments"),
      api.get<{ requests: RequestRow[] }>("/api/maintenance"),
      api.get<{ announcements: AnnouncementRow[] }>("/api/announcements"),
      api.get<{ documents: DocumentRow[] }>("/api/documents"),
      api.get<{ notices: NoticeRow[] }>("/api/vacate-notices"),
      api.get<{ inspections: InspectionRow[] }>("/api/inspections"),
    ])
    if (t.data?.tenant) setTenant(t.data.tenant)
    else setMessage(t.error ?? "Your landlord has not linked you to a unit yet.")
    const own = (l.data?.leases || []).filter((x) => x.status === "ACTIVE")
    setLease(own[0] || null)
    setPayments(p.data?.payments || [])
    setRequests(m.data?.requests || [])
    setAnnouncements(a.data?.announcements || [])
    setDocuments(d.data?.documents || [])
    setNotices(v.data?.notices || [])
    setInspections(i.data?.inspections || [])
    if (t.data?.tenant?.propertyUnit?.id) {
      const v2 = await api.get<{ videoUrl: string | null }>(`/api/unit-videos/approved/${t.data.tenant.propertyUnit.id}`)
      setVideoUrl(v2.data?.videoUrl ?? null)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      setLoading(false)
      return
    }
    void load()
  }, [user, authLoading, load])

  async function markPaid(id: string) {
    setBusy(true)
    setFeedback(null)
    const res = await api.post(`/api/payments/${id}/mark-paid`, {})
    if (res.error) setFeedback({ variant: "error", message: res.error })
    else {
      setFeedback({ variant: "success", message: "Marked as paid. Your landlord sees it." })
      await load()
    }
    setBusy(false)
  }

  async function raiseRequest(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setFeedback(null)
    const res = await api.post("/api/maintenance", {
      title: requestTitle,
      description: requestBody,
      priority: requestPriority,
    })
    if (res.error) setFeedback({ variant: "error", message: res.error })
    else {
      setFeedback({ variant: "success", message: "Request sent to your landlord." })
      setRequestTitle("")
      setRequestBody("")
      await load()
    }
    setBusy(false)
  }

  async function markRead(id: string) {
    await api.post(`/api/announcements/${id}/read`, {})
    await load()
  }

  async function giveNotice(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setFeedback(null)
    const res = await api.post("/api/vacate-notices", {
      requestedMoveOutDate: moveOutDate,
      reason: moveOutReason || undefined,
    })
    if (res.error) setFeedback({ variant: "error", message: res.error })
    else {
      setFeedback({ variant: "success", message: "Notice sent. Your landlord will reply." })
      setMoveOutDate("")
      setMoveOutReason("")
      await load()
    }
    setBusy(false)
  }

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-text-secondary">Loading…</div>
    )
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-xl border border-border bg-surface p-6">
          <h1 className="font-heading text-xl font-bold tracking-tight text-text-primary">My unit</h1>
          <p className="mt-2 text-sm text-text-secondary">
            Sign in to see your unit and your lease.
          </p>
          <Link
            href="/auth?return=%2Fmy-unit"
            className="touch-target mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-600"
          >
            Sign in <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    )
  }

  const openNotice = notices.find((n) => n.status === "PENDING")

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <p className="font-heading text-[11px] font-semibold uppercase tracking-widest text-text-secondary">Tenant</p>
        <h1 className="mt-1 font-heading text-2xl font-bold tracking-tight text-text-primary">My unit</h1>
        {tenant ? (
          <>
            <p className="mt-3 text-sm font-medium text-text-primary">{tenant.propertyUnit.property.title}</p>
            <p className="text-sm text-text-secondary">
              {tenant.propertyUnit.label ?? tenant.propertyUnit.configuration} ·{" "}
              {tenant.propertyUnit.property.city ?? ""} {tenant.propertyUnit.property.region ?? ""}
            </p>
            <p className="mt-1 text-xs text-text-secondary">Moved in {day(tenant.moveInDate)}</p>
            {videoUrl && (
              <a href={videoUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary-600 hover:underline">
                Watch the unit walkthrough <ArrowRight size={14} />
              </a>
            )}
          </>
        ) : (
          <p className="mt-3 text-sm text-text-secondary">
            {message ?? "Your landlord has not linked you to a unit yet."}
          </p>
        )}
      </section>

      {feedback && <FormBanner variant={feedback.variant}>{feedback.message}</FormBanner>}

      {tenant && (
        <>
          <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
            <h2 className="font-heading text-base font-semibold text-text-primary">Your lease</h2>
            {lease ? (
              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                <div><dt className="text-xs text-text-secondary">Monthly rent</dt><dd className="font-medium text-text-primary">{money(lease.monthlyRent)}</dd></div>
                <div><dt className="text-xs text-text-secondary">Deposit</dt><dd className="font-medium text-text-primary">{money(lease.depositAmount)}</dd></div>
                <div><dt className="text-xs text-text-secondary">Rent due day</dt><dd className="font-medium text-text-primary">{lease.rentDueDay ?? "—"}</dd></div>
                <div><dt className="text-xs text-text-secondary">Started</dt><dd className="font-medium text-text-primary">{day(lease.startDate)}</dd></div>
                <div><dt className="text-xs text-text-secondary">Ends</dt><dd className="font-medium text-text-primary">{day(lease.endDate)}</dd></div>
                <div><dt className="text-xs text-text-secondary">Next rent review</dt><dd className="font-medium text-text-primary">{day(lease.nextRentReviewDate)}</dd></div>
                <div><dt className="text-xs text-text-secondary">Review increase</dt><dd className="font-medium text-text-primary">{lease.escalationRate ? `${Number(lease.escalationRate) * 100}%` : "—"}</dd></div>
                <div><dt className="text-xs text-text-secondary">Notice before a rise</dt><dd className="font-medium text-text-primary">{lease.escalationNoticeDays} days</dd></div>
              </dl>
            ) : (
              <p className="mt-3 text-sm text-text-secondary">No lease is recorded yet. Your landlord adds it.</p>
            )}
          </section>

          <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
            <h2 className="font-heading text-base font-semibold text-text-primary">Payments</h2>
            <p className="mt-1 text-sm text-text-secondary">
              Pay your landlord as you agreed, then mark it paid here. The platform does not move money.
            </p>
            {payments.length === 0 ? (
              <p className="mt-3 text-sm text-text-secondary">Nothing is due.</p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <p className="text-sm font-medium text-text-primary">
                        {money(p.amount)} · {p.type}
                      </p>
                      <p className="text-xs text-text-secondary">
                        due {day(p.dueDate)}
                        {p.paidDate ? ` · paid ${day(p.paidDate)}` : ""}
                        {p.description ? ` · ${p.description}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusTone[p.status] ?? "bg-surface-secondary text-text-secondary"}`}>
                        {p.status}
                      </span>
                      {p.status !== "PAID" && (
                        <button type="button" disabled={busy} onClick={() => markPaid(p.id)} className="inline-flex items-center gap-1 rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-700 disabled:opacity-50">
                          <Banknote size={14} /> I paid
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
            <h2 className="font-heading text-base font-semibold text-text-primary">Maintenance</h2>
            <form onSubmit={raiseRequest} className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-sm">
                <span className="text-text-secondary">What is wrong</span>
                <input required value={requestTitle} onChange={(e) => setRequestTitle(e.target.value)} placeholder="Kitchen tap leaks" className="mt-1 w-full rounded-lg border border-border px-3 py-2.5 text-sm" />
              </label>
              <label className="text-sm">
                <span className="text-text-secondary">How urgent</span>
                <select value={requestPriority} onChange={(e) => setRequestPriority(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm">
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </label>
              <label className="text-sm sm:col-span-2">
                <span className="text-text-secondary">Details</span>
                <textarea required rows={2} value={requestBody} onChange={(e) => setRequestBody(e.target.value)} className="mt-1 w-full rounded-lg border border-border px-3 py-2.5 text-sm" />
              </label>
              <div className="sm:col-span-2">
                <button type="submit" disabled={busy} className="rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50">
                  Send request
                </button>
              </div>
            </form>

            {requests.length > 0 && (
              <ul className="mt-4 divide-y divide-border">
                {requests.map((r) => (
                  <li key={r.id} className="py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium text-text-primary">{r.title}</p>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusTone[r.status] ?? "bg-surface-secondary text-text-secondary"}`}>
                        {r.status.replace("_", " ").toLowerCase()}
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary">{new Date(r.createdAt).toLocaleDateString()} · {r.priority.toLowerCase()}</p>
                    <p className="mt-1 whitespace-pre-line text-sm text-text-secondary">{r.description}</p>
                    {r.ownerNote && (
                      <p className="mt-2 rounded-lg bg-surface-secondary p-2 text-sm text-text-primary">
                        Reply: {r.ownerNote}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
            <h2 className="flex items-center gap-2 font-heading text-base font-semibold text-text-primary">
              <Bell size={16} /> Announcements
            </h2>
            {announcements.length === 0 ? (
              <p className="mt-3 text-sm text-text-secondary">Nothing new.</p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {announcements.map((a) => {
                  const read = (a.readBy ?? []).includes(user.id ?? "")
                  return (
                    <li key={a.id} className="py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-text-primary">{a.title}</p>
                        <span className="text-xs text-text-secondary">{new Date(a.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="mt-1 whitespace-pre-line text-sm text-text-secondary">{a.message}</p>
                      {!read && (
                        <button type="button" onClick={() => markRead(a.id)} className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary-600 hover:underline">
                          <Check size={14} /> Mark as read
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
            <h2 className="font-heading text-base font-semibold text-text-primary">Papers</h2>
            {documents.length === 0 ? (
              <p className="mt-3 text-sm text-text-secondary">Your landlord has not shared any papers yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {documents.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <a href={d.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary-600 hover:underline">
                      {d.name}
                    </a>
                    <span className="text-xs text-text-secondary">
                      {d.type.replace(/_/g, " ").toLowerCase()} · {new Date(d.createdAt).toLocaleDateString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
            <h2 className="font-heading text-base font-semibold text-text-primary">Checklists</h2>
            {inspections.length === 0 ? (
              <p className="mt-3 text-sm text-text-secondary">No move-in or move-out checklist yet.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {inspections.map((n) => (
                  <li key={n.id} className="rounded-lg border border-border p-3">
                    <p className="text-sm font-medium text-text-primary">
                      {n.type === "MOVE_IN" ? "Move-in" : "Move-out"} ·{" "}
                      {n.inspectedAt ? new Date(n.inspectedAt).toLocaleDateString() : ""}
                    </p>
                    {n.notes && <p className="mt-1 text-sm text-text-secondary">{n.notes}</p>}
                    {n.items.length > 0 && (
                      <ul className="mt-2 space-y-1 text-xs text-text-secondary">
                        {n.items.map((item) => (
                          <li key={item.id}>
                            {item.name} — {item.condition.toLowerCase()}
                            {item.repairCost ? ` · KES ${Number(item.repairCost).toLocaleString()}` : ""}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
            <h2 className="font-heading text-base font-semibold text-text-primary">Moving out</h2>
            {openNotice ? (
              <p className="mt-2 text-sm text-text-secondary">
                Your notice for {new Date(openNotice.requestedMoveOutDate).toLocaleDateString()} is waiting for a reply.
              </p>
            ) : (
              <form onSubmit={giveNotice} className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-sm">
                  <span className="text-text-secondary">Move-out date</span>
                  <input required type="date" value={moveOutDate} onChange={(e) => setMoveOutDate(e.target.value)} className="mt-1 w-full rounded-lg border border-border px-3 py-2.5 text-sm" />
                </label>
                <label className="text-sm">
                  <span className="text-text-secondary">Reason</span>
                  <input value={moveOutReason} onChange={(e) => setMoveOutReason(e.target.value)} placeholder="Optional" className="mt-1 w-full rounded-lg border border-border px-3 py-2.5 text-sm" />
                </label>
                <div className="sm:col-span-2">
                  <button type="submit" disabled={busy} className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-text-primary hover:bg-surface-secondary disabled:opacity-50">
                    Give notice
                  </button>
                </div>
              </form>
            )}
            {notices.length > 0 && (
              <ul className="mt-3 space-y-1 text-xs text-text-secondary">
                {notices.map((n) => (
                  <li key={n.id}>
                    {new Date(n.requestedMoveOutDate).toLocaleDateString()} — {n.status.toLowerCase()}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <p className="flex items-center gap-2 text-xs text-text-secondary">
        <Building2 size={14} /> This page shows only your own unit.
      </p>
    </div>
  )
}
