"use client"

import { useCallback, useEffect, useState } from "react"
import { api } from "@/lib/api-client"
import { FormBanner } from "@/components/shared/FormFeedback"
import { Bell } from "@/components/ui/icons"

interface PropertyRow { id: string; title: string }
interface TenantRow {
  id: string
  isActive: boolean
  propertyUnitId: string
  user: { firstName: string; lastName: string }
  propertyUnit: { property: { id: string; title: string } }
}
interface AnnouncementRow {
  id: string
  propertyId: string
  tenantId: string | null
  title: string
  message: string
  createdAt: string
  readBy: string[] | null
  property: { title: string }
  tenant: { user: { firstName: string; lastName: string } } | null
}

export function AnnouncementsPanel() {
  const [properties, setProperties] = useState<PropertyRow[]>([])
  const [tenants, setTenants] = useState<TenantRow[]>([])
  const [rows, setRows] = useState<AnnouncementRow[]>([])
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState<{ variant: "error" | "success"; message: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const [propertyId, setPropertyId] = useState("")
  const [tenantId, setTenantId] = useState("")
  const [title, setTitle] = useState("")
  const [message, setMessage] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    const [p, t, a] = await Promise.all([
      api.get<{ properties: PropertyRow[] }>("/api/user/properties"),
      api.get<{ tenants: TenantRow[] }>("/api/tenants"),
      api.get<{ announcements: AnnouncementRow[] }>("/api/announcements"),
    ])
    if (p.data?.properties) setProperties(p.data.properties)
    if (t.data?.tenants) setTenants(t.data.tenants.filter((x) => x.isActive))
    if (a.data?.announcements) setRows(a.data.announcements)
    const err = p.error || a.error
    if (err) setFeedback({ variant: "error", message: err })
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const tenantOptions = tenants.filter((t) => !propertyId || t.propertyUnit.property.id === propertyId)

  async function post(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setFeedback(null)
    const res = await api.post("/api/announcements", {
      propertyId,
      tenantId: tenantId || undefined,
      title,
      message,
    })
    if (res.error) setFeedback({ variant: "error", message: res.error })
    else {
      setFeedback({ variant: "success", message: "Announcement sent to the tenants." })
      setTitle("")
      setMessage("")
      setTenantId("")
      await load()
    }
    setBusy(false)
  }

  async function remove(id: string) {
    setBusy(true)
    const res = await api.delete(`/api/announcements/${id}`)
    if (res.error) setFeedback({ variant: "error", message: res.error })
    else await load()
    setBusy(false)
  }

  return (
    <div className="space-y-6">
      {feedback && <FormBanner variant={feedback.variant}>{feedback.message}</FormBanner>}

      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="font-heading text-base font-semibold text-text-primary">Send an announcement</h2>
        <p className="mt-1 text-sm text-text-secondary">
          Send to every tenant of a property, or to one tenant. Tenants read it on My unit.
        </p>
        {properties.length === 0 ? (
          <p className="mt-2 text-sm text-text-secondary">You have no listings yet.</p>
        ) : (
          <form onSubmit={post} className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-sm">
              <span className="text-text-secondary">Property</span>
              <select required value={propertyId} onChange={(e) => { setPropertyId(e.target.value); setTenantId("") }} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm">
                <option value="">Choose a property</option>
                {properties.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </label>
            <label className="text-sm">
              <span className="text-text-secondary">Who</span>
              <select value={tenantId} onChange={(e) => setTenantId(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm">
                <option value="">All active tenants</option>
                {tenantOptions.map((t) => (
                  <option key={t.id} value={t.id}>{t.user.firstName} {t.user.lastName}</option>
                ))}
              </select>
            </label>
            <label className="text-sm sm:col-span-2">
              <span className="text-text-secondary">Title</span>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Water shut-off on Saturday" className="mt-1 w-full rounded-lg border border-border px-3 py-2.5 text-sm" />
            </label>
            <label className="text-sm sm:col-span-2">
              <span className="text-text-secondary">Message</span>
              <textarea required rows={3} value={message} onChange={(e) => setMessage(e.target.value)} className="mt-1 w-full rounded-lg border border-border px-3 py-2.5 text-sm" />
            </label>
            <div className="sm:col-span-2">
              <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-3 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50">
                <Bell size={18} /> Send
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="font-heading text-base font-semibold text-text-primary">Sent</h2>
        {loading ? (
          <p className="mt-3 text-sm text-text-secondary">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">Nothing sent yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {rows.map((a) => (
              <li key={a.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-text-primary">{a.title}</p>
                  <p className="text-xs text-text-secondary">
                    {a.property.title} ·{" "}
                    {a.tenant ? `only ${a.tenant.user.firstName} ${a.tenant.user.lastName}` : "all tenants"} ·{" "}
                    {new Date(a.createdAt).toLocaleDateString()} · read by {(a.readBy ?? []).length}
                  </p>
                  <p className="mt-1 whitespace-pre-line text-sm text-text-secondary">{a.message}</p>
                </div>
                <button type="button" disabled={busy} onClick={() => remove(a.id)} className="rounded-lg border border-border px-3 py-1.5 text-xs text-text-secondary hover:bg-surface-secondary disabled:opacity-50">
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
