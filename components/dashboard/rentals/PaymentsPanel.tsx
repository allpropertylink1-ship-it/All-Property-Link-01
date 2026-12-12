"use client"

import { useCallback, useEffect, useState } from "react"
import { api } from "@/lib/api-client"
import { FormBanner } from "@/components/shared/FormFeedback"
import { Banknote, Plus } from "@/components/ui/icons"

interface TenantRow {
  id: string
  isActive: boolean
  user: { firstName: string; lastName: string }
  propertyUnit: { label: string | null; configuration: string; property: { title: string } }
}

interface PaymentRow {
  id: string
  tenantId: string
  type: string
  amount: string | number
  currency: string
  dueDate: string | null
  paidDate: string | null
  status: string
  description: string | null
  tenant: { user: { firstName: string; lastName: string }; propertyUnit: { property: { title: string } } }
}

const money = (v: string | number | null) =>
  v === null || v === undefined ? "—" : `KES ${Number(v).toLocaleString()}`
const day = (v: string | null) => (v ? new Date(v).toLocaleDateString() : "—")

const statusTone: Record<string, string> = {
  PAID: "bg-green-50 text-green-700",
  PENDING: "bg-amber-50 text-amber-700",
  LATE: "bg-red-50 text-red-700",
  PARTIAL: "bg-blue-50 text-blue-700",
}

export function PaymentsPanel() {
  const [tenants, setTenants] = useState<TenantRow[]>([])
  const [payments, setPayments] = useState<PaymentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState<{ variant: "error" | "success"; message: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const [tenantId, setTenantId] = useState("")
  const [type, setType] = useState("RENT")
  const [amount, setAmount] = useState("")
  const [dueDate, setDueDate] = useState("")
  const [description, setDescription] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    const [t, p] = await Promise.all([
      api.get<{ tenants: TenantRow[] }>("/api/tenants"),
      api.get<{ payments: PaymentRow[] }>("/api/payments"),
    ])
    if (t.data?.tenants) setTenants(t.data.tenants.filter((x) => x.isActive))
    if (p.data?.payments) setPayments(p.data.payments)
    const err = t.error || p.error
    if (err) setFeedback({ variant: "error", message: err })
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function addCharge(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setFeedback(null)
    const res = await api.post("/api/payments", {
      tenantId,
      type,
      amount: Number(amount),
      dueDate: dueDate || undefined,
      description: description || undefined,
    })
    if (res.error) setFeedback({ variant: "error", message: res.error })
    else {
      setFeedback({ variant: "success", message: "Charge recorded. The tenant sees it on My unit." })
      setAmount("")
      setDueDate("")
      setDescription("")
      await load()
    }
    setBusy(false)
  }

  async function markPaid(id: string) {
    setBusy(true)
    const res = await api.post(`/api/payments/${id}/mark-paid`, {})
    if (res.error) setFeedback({ variant: "error", message: res.error })
    else await load()
    setBusy(false)
  }

  async function remove(id: string) {
    setBusy(true)
    const res = await api.delete(`/api/payments/${id}`)
    if (res.error) setFeedback({ variant: "error", message: res.error })
    else await load()
    setBusy(false)
  }

  return (
    <div className="space-y-6">
      {feedback && <FormBanner variant={feedback.variant}>{feedback.message}</FormBanner>}

      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="font-heading text-base font-semibold text-text-primary">Record a charge</h2>
        <p className="mt-1 text-sm text-text-secondary">
          The platform moves no money. Record what is due, and the tenant marks it paid on My unit.
        </p>
        {tenants.length === 0 ? (
          <p className="mt-2 text-sm text-text-secondary">Add a tenant first.</p>
        ) : (
          <form onSubmit={addCharge} className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-sm">
              <span className="text-text-secondary">Tenant</span>
              <select required value={tenantId} onChange={(e) => setTenantId(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm">
                <option value="">Choose a tenant</option>
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.user.firstName} {t.user.lastName} · {t.propertyUnit.property.title} · {t.propertyUnit.label ?? t.propertyUnit.configuration}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <span className="text-text-secondary">Type</span>
              <select value={type} onChange={(e) => setType(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm">
                <option value="RENT">Rent</option>
                <option value="UTILITY">Utility</option>
                <option value="DEPOSIT">Deposit</option>
                <option value="OTHER">Other</option>
              </select>
            </label>
            <label className="text-sm">
              <span className="text-text-secondary">Amount (KES)</span>
              <input required type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1 w-full rounded-lg border border-border px-3 py-2.5 text-sm" />
            </label>
            <label className="text-sm">
              <span className="text-text-secondary">Due date</span>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="mt-1 w-full rounded-lg border border-border px-3 py-2.5 text-sm" />
            </label>
            <label className="text-sm sm:col-span-2">
              <span className="text-text-secondary">Note</span>
              <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional, for example March rent" className="mt-1 w-full rounded-lg border border-border px-3 py-2.5 text-sm" />
            </label>
            <div className="sm:col-span-2">
              <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-3 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50">
                <Plus size={18} /> Record charge
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="font-heading text-base font-semibold text-text-primary">Payments</h2>
        {loading ? (
          <p className="mt-3 text-sm text-text-secondary">Loading…</p>
        ) : payments.length === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">No payments recorded yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-text-primary">
                    {p.tenant.user.firstName} {p.tenant.user.lastName} · {money(p.amount)} · {p.type}
                  </p>
                  <p className="text-xs text-text-secondary">
                    {p.tenant.propertyUnit.property.title} · due {day(p.dueDate)}
                    {p.paidDate ? ` · paid ${day(p.paidDate)}` : ""}
                    {p.description ? ` · ${p.description}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusTone[p.status] ?? "bg-surface-secondary text-text-secondary"}`}>
                    {p.status}
                  </span>
                  {p.status !== "PAID" && (
                    <button type="button" disabled={busy} onClick={() => markPaid(p.id)} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-primary-600 hover:bg-primary-50 disabled:opacity-50">
                      <Banknote size={14} /> Mark paid
                    </button>
                  )}
                  <button type="button" disabled={busy} onClick={() => remove(p.id)} className="rounded-lg border border-border px-3 py-1.5 text-xs text-text-secondary hover:bg-surface-secondary disabled:opacity-50">
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
