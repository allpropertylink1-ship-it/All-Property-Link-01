"use client"

import { useCallback, useEffect, useState } from "react"
import { api } from "@/lib/api-client"
import { FormBanner } from "@/components/shared/FormFeedback"
import { Check, X } from "@/components/ui/icons"

interface NoticeRow {
  id: string
  requestedMoveOutDate: string
  reason: string | null
  status: string
  createdAt: string
  tenant: {
    user: { firstName: string; lastName: string }
    propertyUnit: { label: string | null; configuration: string; property: { title: string } }
  }
}

export function VacatePanel() {
  const [rows, setRows] = useState<NoticeRow[]>([])
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState<{ variant: "error" | "success"; message: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const res = await api.get<{ notices: NoticeRow[] }>("/api/vacate-notices")
    if (res.data?.notices) setRows(res.data.notices)
    if (res.error) setFeedback({ variant: "error", message: res.error })
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function answer(id: string, status: "APPROVED" | "REJECTED") {
    setBusy(true)
    setFeedback(null)
    const res = await api.patch(`/api/vacate-notices/${id}`, { status })
    if (res.error) setFeedback({ variant: "error", message: res.error })
    else {
      setFeedback({ variant: "success", message: "Notice answered." })
      await load()
    }
    setBusy(false)
  }

  const pending = rows.filter((r) => r.status === "PENDING")
  const answered = rows.filter((r) => r.status !== "PENDING")

  return (
    <div className="space-y-6">
      {feedback && <FormBanner variant={feedback.variant}>{feedback.message}</FormBanner>}

      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="font-heading text-base font-semibold text-text-primary">Notices to vacate</h2>
        <p className="mt-1 text-sm text-text-secondary">
          A tenant gives notice from My unit. Accept or decline it here. Accepting records the answer only;
          you still press Mark moved out when the unit is empty.
        </p>
        {loading ? (
          <p className="mt-3 text-sm text-text-secondary">Loading…</p>
        ) : pending.length === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">No open notices.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {pending.map((n) => (
              <li key={n.id} className="rounded-xl border border-border p-4">
                <p className="text-sm font-medium text-text-primary">
                  {n.tenant.user.firstName} {n.tenant.user.lastName} wants to move out on{" "}
                  {new Date(n.requestedMoveOutDate).toLocaleDateString()}
                </p>
                <p className="text-xs text-text-secondary">
                  {n.tenant.propertyUnit.property.title} · {n.tenant.propertyUnit.label ?? n.tenant.propertyUnit.configuration}
                </p>
                {n.reason && <p className="mt-1 text-sm text-text-secondary">{n.reason}</p>}
                <div className="mt-3 flex gap-2">
                  <button type="button" disabled={busy} onClick={() => answer(n.id, "APPROVED")} className="inline-flex items-center gap-1 rounded-lg bg-primary-600 px-3 py-2 text-xs font-medium text-white hover:bg-primary-700 disabled:opacity-50">
                    <Check size={14} /> Accept
                  </button>
                  <button type="button" disabled={busy} onClick={() => answer(n.id, "REJECTED")} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-xs text-text-secondary hover:bg-surface-secondary disabled:opacity-50">
                    <X size={14} /> Decline
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {answered.length > 0 && (
        <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
          <h2 className="font-heading text-base font-semibold text-text-primary">Answered</h2>
          <ul className="mt-3 divide-y divide-border">
            {answered.map((n) => (
              <li key={n.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span className="text-text-primary">
                  {n.tenant.user.firstName} {n.tenant.user.lastName} · {new Date(n.requestedMoveOutDate).toLocaleDateString()}
                </span>
                <span className="text-xs text-text-secondary">{n.status}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
