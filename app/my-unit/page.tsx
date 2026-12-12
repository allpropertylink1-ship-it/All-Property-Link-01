"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useAuth } from "@/lib/auth-context"
import { api } from "@/lib/api-client"
import { Building2, ArrowRight } from "@/components/ui/icons"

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

const money = (v: string | number | null) =>
  v === null || v === undefined ? "—" : `KES ${Number(v).toLocaleString()}`

const day = (v: string | null) => (v ? new Date(v).toLocaleDateString() : "—")

export default function MyUnitPage() {
  const { user, loading: authLoading } = useAuth()
  const [tenant, setTenant] = useState<TenantAccount | null>(null)
  const [lease, setLease] = useState<MyLease | null>(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      setLoading(false)
      return
    }
    let cancelled = false
    ;(async () => {
      const [t, l] = await Promise.all([
        api.get<{ tenant: TenantAccount }>("/api/tenants/me"),
        api.get<{ leases: MyLease[] }>("/api/leases"),
      ])
      if (cancelled) return
      if (t.data?.tenant) setTenant(t.data.tenant)
      else setMessage(t.error || "No unit is linked to this account yet.")
      const own = (l.data?.leases || []).filter((x) => x.status === "ACTIVE")
      setLease(own[0] || null)
      setLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [user, authLoading])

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
          </>
        ) : (
          <p className="mt-3 text-sm text-text-secondary">
            {message ?? "No unit is linked to this account yet."} Your landlord adds you to a unit.
          </p>
        )}
      </section>

      {tenant && (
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
      )}

      <p className="flex items-center gap-2 text-xs text-text-secondary">
        <Building2 size={14} /> This page shows only your own unit.
      </p>
    </div>
  )
}
