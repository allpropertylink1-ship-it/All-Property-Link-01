"use client"

import { useCallback, useEffect, useState } from "react"
import { api } from "@/lib/api-client"
import { FormBanner } from "@/components/shared/FormFeedback"
import { Plus, X } from "@/components/ui/icons"

interface TenantRow {
  id: string
  isActive: boolean
  user: { firstName: string; lastName: string }
  propertyUnit: { label: string | null; configuration: string; property: { title: string } }
}

interface ItemRow { name: string; condition: string; notes: string; repairCost: string }

interface InspectionRow {
  id: string
  type: string
  inspectedAt: string | null
  notes: string | null
  createdAt: string
  tenant: { user: { firstName: string; lastName: string } }
  unit: { label: string | null; configuration: string }
  items: { id: string; name: string; condition: string; notes: string | null; repairCost: string | number | null }[]
}

const conditions = ["GOOD", "FAIR", "DAMAGED", "MISSING"]

export function InspectionsPanel() {
  const [tenants, setTenants] = useState<TenantRow[]>([])
  const [rows, setRows] = useState<InspectionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState<{ variant: "error" | "success"; message: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const [tenantId, setTenantId] = useState("")
  const [type, setType] = useState("MOVE_IN")
  const [notes, setNotes] = useState("")
  const [items, setItems] = useState<ItemRow[]>([{ name: "", condition: "GOOD", notes: "", repairCost: "" }])

  const load = useCallback(async () => {
    setLoading(true)
    const [t, i] = await Promise.all([
      api.get<{ tenants: TenantRow[] }>("/api/tenants"),
      api.get<{ inspections: InspectionRow[] }>("/api/inspections"),
    ])
    if (t.data?.tenants) setTenants(t.data.tenants)
    if (i.data?.inspections) setRows(i.data.inspections)
    const err = t.error || i.error
    if (err) setFeedback({ variant: "error", message: err })
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  function setItem(index: number, patch: Partial<ItemRow>) {
    setItems(items.map((item, i) => (i === index ? { ...item, ...patch } : item)))
  }

  async function add(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setFeedback(null)
    const res = await api.post("/api/inspections", {
      tenantId,
      type,
      notes: notes || undefined,
      items: items
        .filter((i) => i.name.trim())
        .map((i) => ({
          name: i.name.trim(),
          condition: i.condition,
          notes: i.notes || undefined,
          repairCost: i.repairCost ? Number(i.repairCost) : undefined,
        })),
    })
    if (res.error) setFeedback({ variant: "error", message: res.error })
    else {
      setFeedback({ variant: "success", message: "Checklist saved." })
      setNotes("")
      setItems([{ name: "", condition: "GOOD", notes: "", repairCost: "" }])
      await load()
    }
    setBusy(false)
  }

  return (
    <div className="space-y-6">
      {feedback && <FormBanner variant={feedback.variant}>{feedback.message}</FormBanner>}

      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="font-heading text-base font-semibold text-text-primary">New checklist</h2>
        <p className="mt-1 text-sm text-text-secondary">
          Record the condition of each item at move-in or move-out. A repair cost feeds the deposit talk.
        </p>
        {tenants.length === 0 ? (
          <p className="mt-2 text-sm text-text-secondary">Add a tenant first.</p>
        ) : (
          <form onSubmit={add} className="mt-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm">
                <span className="text-text-secondary">Tenant</span>
                <select required value={tenantId} onChange={(e) => setTenantId(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm">
                  <option value="">Choose a tenant</option>
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>{t.user.firstName} {t.user.lastName} · {t.propertyUnit.label ?? t.propertyUnit.configuration}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                <span className="text-text-secondary">Type</span>
                <select value={type} onChange={(e) => setType(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm">
                  <option value="MOVE_IN">Move-in</option>
                  <option value="MOVE_OUT">Move-out</option>
                </select>
              </label>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-text-secondary">Items</p>
              {items.map((item, i) => (
                <div key={i} className="grid gap-2 sm:grid-cols-12">
                  <input
                    value={item.name}
                    onChange={(e) => setItem(i, { name: e.target.value })}
                    placeholder="Item, for example kitchen tap"
                    className="rounded-lg border border-border px-3 py-2 text-sm sm:col-span-5"
                  />
                  <select value={item.condition} onChange={(e) => setItem(i, { condition: e.target.value })} className="rounded-lg border border-border bg-surface px-3 py-2 text-sm sm:col-span-3">
                    {conditions.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <input
                    type="number"
                    min="0"
                    value={item.repairCost}
                    onChange={(e) => setItem(i, { repairCost: e.target.value })}
                    placeholder="Repair KES"
                    className="rounded-lg border border-border px-3 py-2 text-sm sm:col-span-3"
                  />
                  <button
                    type="button"
                    onClick={() => setItems(items.length === 1 ? items : items.filter((_, x) => x !== i))}
                    className="rounded-lg border border-border px-2 py-2 text-text-secondary sm:col-span-1"
                    aria-label="Remove item"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
              <button type="button" onClick={() => setItems([...items, { name: "", condition: "GOOD", notes: "", repairCost: "" }])} className="inline-flex items-center gap-1 text-xs font-medium text-primary-600 hover:underline">
                <Plus size={14} /> Add an item
              </button>
            </div>

            <label className="block text-sm">
              <span className="text-text-secondary">Notes</span>
              <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" />
            </label>

            <button type="submit" disabled={busy} className="rounded-lg bg-primary-600 px-4 py-3 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50">
              Save checklist
            </button>
          </form>
        )}
      </section>

      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="font-heading text-base font-semibold text-text-primary">Checklists</h2>
        {loading ? (
          <p className="mt-3 text-sm text-text-secondary">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">No checklists yet.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {rows.map((r) => (
              <li key={r.id} className="rounded-xl border border-border p-4">
                <p className="text-sm font-medium text-text-primary">
                  {r.type === "MOVE_IN" ? "Move-in" : "Move-out"} · {r.tenant.user.firstName} {r.tenant.user.lastName}
                </p>
                <p className="text-xs text-text-secondary">
                  {r.unit.label ?? r.unit.configuration} · {r.inspectedAt ? new Date(r.inspectedAt).toLocaleDateString() : new Date(r.createdAt).toLocaleDateString()}
                </p>
                {r.notes && <p className="mt-1 text-sm text-text-secondary">{r.notes}</p>}
                {r.items.length > 0 && (
                  <ul className="mt-2 space-y-1 text-xs text-text-secondary">
                    {r.items.map((item) => (
                      <li key={item.id}>
                        {item.name} — {item.condition}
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
    </div>
  )
}
