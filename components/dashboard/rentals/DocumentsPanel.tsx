"use client"

import { useCallback, useEffect, useState } from "react"
import { api } from "@/lib/api-client"
import { FormBanner } from "@/components/shared/FormFeedback"
import { Plus } from "@/components/ui/icons"

interface TenantRow {
  id: string
  isActive: boolean
  user: { firstName: string; lastName: string }
  propertyUnit: { property: { title: string } }
}

interface DocumentRow {
  id: string
  type: string
  name: string
  url: string
  createdAt: string
  tenant: { user: { firstName: string; lastName: string } } | null
  unit: { label: string | null; configuration: string } | null
}

const types = [
  { value: "SIGNED_LEASE", label: "Signed lease" },
  { value: "TENANT_ID", label: "Tenant ID" },
  { value: "OWNER_ID", label: "Owner ID" },
  { value: "RECEIPT", label: "Receipt" },
  { value: "INSPECTION_PHOTO", label: "Inspection photo" },
  { value: "OTHER", label: "Other" },
]

export function DocumentsPanel() {
  const [tenants, setTenants] = useState<TenantRow[]>([])
  const [docs, setDocs] = useState<DocumentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState<{ variant: "error" | "success"; message: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const [tenantId, setTenantId] = useState("")
  const [type, setType] = useState("SIGNED_LEASE")
  const [name, setName] = useState("")
  const [url, setUrl] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    const [t, d] = await Promise.all([
      api.get<{ tenants: TenantRow[] }>("/api/tenants"),
      api.get<{ documents: DocumentRow[] }>("/api/documents"),
    ])
    if (t.data?.tenants) setTenants(t.data.tenants)
    if (d.data?.documents) setDocs(d.data.documents)
    const err = t.error || d.error
    if (err) setFeedback({ variant: "error", message: err })
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function add(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setFeedback(null)
    const res = await api.post("/api/documents", { tenantId, type, name, url: url.trim() })
    if (res.error) setFeedback({ variant: "error", message: res.error })
    else {
      setFeedback({ variant: "success", message: "Paper saved. The tenant sees it on My unit." })
      setName("")
      setUrl("")
      await load()
    }
    setBusy(false)
  }

  async function remove(id: string) {
    setBusy(true)
    const res = await api.delete(`/api/documents/${id}`)
    if (res.error) setFeedback({ variant: "error", message: res.error })
    else await load()
    setBusy(false)
  }

  return (
    <div className="space-y-6">
      {feedback && <FormBanner variant={feedback.variant}>{feedback.message}</FormBanner>}

      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="font-heading text-base font-semibold text-text-primary">Add a paper</h2>
        <p className="mt-1 text-sm text-text-secondary">
          Upload the file elsewhere (for example Google Drive) and paste the link here. Only you and the tenant can open it.
        </p>
        {tenants.length === 0 ? (
          <p className="mt-2 text-sm text-text-secondary">Add a tenant first.</p>
        ) : (
          <form onSubmit={add} className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-sm">
              <span className="text-text-secondary">Tenant</span>
              <select required value={tenantId} onChange={(e) => setTenantId(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm">
                <option value="">Choose a tenant</option>
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>{t.user.firstName} {t.user.lastName} · {t.propertyUnit.property.title}</option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <span className="text-text-secondary">Type</span>
              <select value={type} onChange={(e) => setType(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm">
                {types.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </label>
            <label className="text-sm">
              <span className="text-text-secondary">Name</span>
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Lease 2026, signed" className="mt-1 w-full rounded-lg border border-border px-3 py-2.5 text-sm" />
            </label>
            <label className="text-sm">
              <span className="text-text-secondary">File link</span>
              <input required type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" className="mt-1 w-full rounded-lg border border-border px-3 py-2.5 text-sm" />
            </label>
            <div className="sm:col-span-2">
              <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-3 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50">
                <Plus size={18} /> Save paper
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="font-heading text-base font-semibold text-text-primary">Papers</h2>
        {loading ? (
          <p className="mt-3 text-sm text-text-secondary">Loading…</p>
        ) : docs.length === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">No papers yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {docs.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <a href={d.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary-600 hover:underline">
                    {d.name}
                  </a>
                  <p className="text-xs text-text-secondary">
                    {d.type.replace(/_/g, " ").toLowerCase()} ·{" "}
                    {d.tenant ? `${d.tenant.user.firstName} ${d.tenant.user.lastName}` : d.unit ? d.unit.label ?? d.unit.configuration : "unit"} ·{" "}
                    {new Date(d.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <button type="button" disabled={busy} onClick={() => remove(d.id)} className="rounded-lg border border-border px-3 py-1.5 text-xs text-text-secondary hover:bg-surface-secondary disabled:opacity-50">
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
