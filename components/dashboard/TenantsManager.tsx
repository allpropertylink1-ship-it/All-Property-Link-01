"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { api } from "@/lib/api-client"
import { FormBanner } from "@/components/shared/FormFeedback"
import { Plus, User, X } from "@/components/ui/icons"

interface UnitSummary {
  id: string
  configuration: string
  label?: string | null
  price: string | number | null
  bedrooms: number | null
}

interface PropertySummary {
  id: string
  title: string
  city: string | null
  units: UnitSummary[]
}

interface TenantRow {
  id: string
  userId: string
  propertyUnitId: string
  moveInDate: string | null
  isActive: boolean
  notes: string | null
  user: { firstName: string; lastName: string; email: string | null; phone: string | null }
  propertyUnit: {
    id: string
    label: string | null
    configuration: string
    property: { id: string; title: string; city: string | null }
  }
}

interface LeaseRow {
  id: string
  tenantId: string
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

const money = (v: string | number | null) =>
  v === null || v === undefined ? "—" : `KES ${Number(v).toLocaleString()}`

const day = (v: string | null) => (v ? new Date(v).toLocaleDateString() : "—")

export function TenantsManager() {
  const [properties, setProperties] = useState<PropertySummary[]>([])
  const [tenants, setTenants] = useState<TenantRow[]>([])
  const [leases, setLeases] = useState<LeaseRow[]>([])
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState<{ variant: "error" | "success"; message: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const [unitId, setUnitId] = useState("")
  const [email, setEmail] = useState("")
  const [moveInDate, setMoveInDate] = useState("")
  const [notes, setNotes] = useState("")

  const [leaseFor, setLeaseFor] = useState<string | null>(null)
  const [rent, setRent] = useState("")
  const [deposit, setDeposit] = useState("")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [dueDay, setDueDay] = useState("5")
  const [escalation, setEscalation] = useState("")
  const [noticeDays, setNoticeDays] = useState("90")
  const [reviewDate, setReviewDate] = useState("")

  const load = useCallback(async () => {
    setLoading(true)
    const [p, t, l] = await Promise.all([
      api.get<{ properties: PropertySummary[] }>("/api/user/properties"),
      api.get<{ tenants: TenantRow[] }>("/api/tenants"),
      api.get<{ leases: LeaseRow[] }>("/api/leases"),
    ])
    if (p.data?.properties) setProperties(p.data.properties.filter((x) => (x.units || []).length > 0))
    if (t.data?.tenants) setTenants(t.data.tenants)
    if (l.data?.leases) setLeases(l.data.leases)
    const err = p.error || t.error
    if (err) setFeedback({ variant: "error", message: err })
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const unitOptions = useMemo(
    () =>
      properties.flatMap((p) =>
        (p.units || []).map((u) => ({
          id: u.id,
          label: `${p.title} · ${u.label ?? u.configuration}${u.price ? ` · ${money(u.price)}` : ""}`,
        }))
      ),
    [properties]
  )

  const leaseForTenant = (tenantId: string) =>
    leases.find((l) => l.tenantId === tenantId && l.status === "ACTIVE") || null

  async function addTenant(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setFeedback(null)
    const res = await api.post<{ tenant: TenantRow }>("/api/tenants", {
      propertyUnitId: unitId,
      email: email.trim(),
      moveInDate: moveInDate || undefined,
      notes: notes || undefined,
    })
    if (res.error) {
      setFeedback({ variant: "error", message: res.error })
    } else {
      setFeedback({ variant: "success", message: "Tenant added to the unit." })
      setUnitId("")
      setEmail("")
      setMoveInDate("")
      setNotes("")
      await load()
    }
    setBusy(false)
  }

  async function addLease(e: React.FormEvent, tenantId: string) {
    e.preventDefault()
    setBusy(true)
    setFeedback(null)
    const res = await api.post<{ lease: LeaseRow }>("/api/leases", {
      tenantId,
      startDate,
      monthlyRent: rent ? Number(rent) : undefined,
      depositAmount: deposit ? Number(deposit) : undefined,
      endDate: endDate || undefined,
      rentDueDay: dueDay ? Number(dueDay) : undefined,
      escalationRate: escalation ? Number(escalation) / 100 : undefined,
      escalationNoticeDays: noticeDays ? Number(noticeDays) : undefined,
      nextRentReviewDate: reviewDate || undefined,
    })
    if (res.error) {
      setFeedback({ variant: "error", message: res.error })
    } else {
      setFeedback({ variant: "success", message: "Lease saved." })
      setLeaseFor(null)
      setRent("")
      setDeposit("")
      setStartDate("")
      setEndDate("")
      setEscalation("")
      setReviewDate("")
      await load()
    }
    setBusy(false)
  }

  async function endTenancy(id: string) {
    setBusy(true)
    const res = await api.delete<{ success: boolean }>(`/api/tenants/${id}`)
    if (res.error) setFeedback({ variant: "error", message: res.error })
    else {
      setFeedback({ variant: "success", message: "Tenant marked as moved out. History is kept." })
      await load()
    }
    setBusy(false)
  }

  const activeTenants = tenants.filter((t) => t.isActive)

  return (
    <div className="space-y-6">
      <section aria-labelledby="tenants-heading" className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <p className="font-heading text-[11px] font-semibold uppercase tracking-widest text-text-secondary">Rentals</p>
        <h1 id="tenants-heading" className="mt-1 font-heading text-2xl font-bold tracking-tight text-text-primary">
          Tenants &amp; Leases
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Add a tenant to one of your units, then record the lease. The tenant uses their own All Property Link account.
        </p>
      </section>

      {feedback && <FormBanner variant={feedback.variant}>{feedback.message}</FormBanner>}

      <section aria-labelledby="add-tenant-heading" className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <h2 id="add-tenant-heading" className="font-heading text-base font-semibold text-text-primary">Add a tenant</h2>
        {unitOptions.length === 0 ? (
          <p className="mt-2 text-sm text-text-secondary">
            You have no units yet. Create a listing with at least one unit first, then come back.
          </p>
        ) : (
          <form onSubmit={addTenant} className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-sm">
              <span className="text-text-secondary">Unit</span>
              <select
                required
                value={unitId}
                onChange={(e) => setUnitId(e.target.value)}
                className="touch-target mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-text-primary"
              >
                <option value="">Choose a unit</option>
                {unitOptions.map((u) => (
                  <option key={u.id} value={u.id}>{u.label}</option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <span className="text-text-secondary">Tenant email</span>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tenant@example.com"
                className="touch-target mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-text-primary"
              />
            </label>
            <label className="text-sm">
              <span className="text-text-secondary">Move-in date</span>
              <input
                type="date"
                value={moveInDate}
                onChange={(e) => setMoveInDate(e.target.value)}
                className="touch-target mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-text-primary"
              />
            </label>
            <label className="text-sm">
              <span className="text-text-secondary">Notes</span>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional"
                className="touch-target mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-text-primary"
              />
            </label>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={busy}
                className="touch-target inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-3 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50"
              >
                <Plus size={18} /> Add tenant
              </button>
            </div>
          </form>
        )}
      </section>

      <section aria-labelledby="tenant-list-heading" className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <h2 id="tenant-list-heading" className="font-heading text-base font-semibold text-text-primary">
          Current tenants {activeTenants.length > 0 ? `(${activeTenants.length})` : ""}
        </h2>
        {loading ? (
          <p className="mt-3 text-sm text-text-secondary">Loading…</p>
        ) : activeTenants.length === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">No active tenants yet.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {activeTenants.map((t) => {
              const lease = leaseForTenant(t.id)
              return (
                <li key={t.id} className="rounded-xl border border-border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-text-primary">
                        {t.user.firstName} {t.user.lastName}
                      </p>
                      <p className="text-xs text-text-secondary">
                        {t.user.email ?? "—"} · {t.propertyUnit.property.title} ·{" "}
                        {t.propertyUnit.label ?? t.propertyUnit.configuration} · moved in {day(t.moveInDate)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => endTenancy(t.id)}
                      className="touch-target rounded-lg border border-border px-3 py-2 text-xs font-medium text-text-secondary hover:bg-surface-secondary disabled:opacity-50"
                    >
                      Mark moved out
                    </button>
                  </div>

                  {lease ? (
                    <dl className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                      <div><dt className="text-text-secondary">Rent</dt><dd className="font-medium text-text-primary">{money(lease.monthlyRent)}</dd></div>
                      <div><dt className="text-text-secondary">Deposit</dt><dd className="font-medium text-text-primary">{money(lease.depositAmount)}</dd></div>
                      <div><dt className="text-text-secondary">Due day</dt><dd className="font-medium text-text-primary">{lease.rentDueDay ?? "—"}</dd></div>
                      <div><dt className="text-text-secondary">Lease ends</dt><dd className="font-medium text-text-primary">{day(lease.endDate)}</dd></div>
                      <div><dt className="text-text-secondary">Escalation</dt><dd className="font-medium text-text-primary">{lease.escalationRate ? `${Number(lease.escalationRate) * 100}%` : "—"}</dd></div>
                      <div><dt className="text-text-secondary">Notice</dt><dd className="font-medium text-text-primary">{lease.escalationNoticeDays} days</dd></div>
                      <div><dt className="text-text-secondary">Next review</dt><dd className="font-medium text-text-primary">{day(lease.nextRentReviewDate)}</dd></div>
                    </dl>
                  ) : leaseFor === t.id ? (
                    <form onSubmit={(e) => addLease(e, t.id)} className="mt-4 grid gap-3 sm:grid-cols-3">
                      <label className="text-xs">
                        <span className="text-text-secondary">Start date</span>
                        <input required type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" />
                      </label>
                      <label className="text-xs">
                        <span className="text-text-secondary">End date</span>
                        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" />
                      </label>
                      <label className="text-xs">
                        <span className="text-text-secondary">Monthly rent (KES)</span>
                        <input type="number" min="0" value={rent} onChange={(e) => setRent(e.target.value)} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" />
                      </label>
                      <label className="text-xs">
                        <span className="text-text-secondary">Deposit (KES)</span>
                        <input type="number" min="0" value={deposit} onChange={(e) => setDeposit(e.target.value)} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" />
                      </label>
                      <label className="text-xs">
                        <span className="text-text-secondary">Rent due day</span>
                        <input type="number" min="1" max="28" value={dueDay} onChange={(e) => setDueDay(e.target.value)} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" />
                      </label>
                      <label className="text-xs">
                        <span className="text-text-secondary">Escalation (% per review)</span>
                        <input type="number" min="0" step="0.1" value={escalation} onChange={(e) => setEscalation(e.target.value)} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" />
                      </label>
                      <label className="text-xs">
                        <span className="text-text-secondary">Notice before a rise (days)</span>
                        <input type="number" min="0" value={noticeDays} onChange={(e) => setNoticeDays(e.target.value)} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" />
                      </label>
                      <label className="text-xs">
                        <span className="text-text-secondary">Next rent review</span>
                        <input type="date" value={reviewDate} onChange={(e) => setReviewDate(e.target.value)} className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm" />
                      </label>
                      <div className="flex items-end gap-2">
                        <button type="submit" disabled={busy} className="rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50">
                          Save lease
                        </button>
                        <button type="button" onClick={() => setLeaseFor(null)} className="rounded-lg border border-border px-3 py-2.5 text-sm text-text-secondary">
                          <X size={16} />
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setLeaseFor(t.id)}
                      className="touch-target mt-3 inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-primary-600 hover:bg-primary-50"
                    >
                      <User size={14} /> Add the lease
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
