"use client"

import { useCallback, useEffect, useState } from "react"
import { api } from "@/lib/api-client"
import { FormBanner } from "@/components/shared/FormFeedback"
import { Check } from "@/components/ui/icons"

interface RequestRow {
  id: string
  title: string
  description: string
  status: string
  priority: string
  ownerNote: string | null
  createdAt: string
  tenant: {
    user: { firstName: string; lastName: string }
    propertyUnit: { label: string | null; configuration: string; property: { title: string } }
  }
}

const statuses = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]
const priorities = ["LOW", "MEDIUM", "HIGH", "URGENT"]

export function MaintenancePanel() {
  const [requests, setRequests] = useState<RequestRow[]>([])
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState<{ variant: "error" | "success"; message: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState<Record<string, { status: string; priority: string; ownerNote: string }>>({})

  const load = useCallback(async () => {
    setLoading(true)
    const res = await api.get<{ requests: RequestRow[] }>("/api/maintenance")
    if (res.data?.requests) {
      setRequests(res.data.requests)
      setDraft(
        Object.fromEntries(
          res.data.requests.map((r) => [r.id, { status: r.status, priority: r.priority, ownerNote: r.ownerNote ?? "" }])
        )
      )
    }
    if (res.error) setFeedback({ variant: "error", message: res.error })
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function save(id: string) {
    const d = draft[id]
    if (!d) return
    setBusy(true)
    setFeedback(null)
    const res = await api.patch(`/api/maintenance/${id}`, d)
    if (res.error) setFeedback({ variant: "error", message: res.error })
    else {
      setFeedback({ variant: "success", message: "Request updated." })
      await load()
    }
    setBusy(false)
  }

  return (
    <div className="space-y-6">
      {feedback && <FormBanner variant={feedback.variant}>{feedback.message}</FormBanner>}

      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="font-heading text-base font-semibold text-text-primary">Maintenance requests</h2>
        <p className="mt-1 text-sm text-text-secondary">
          Tenants raise a request from My unit. Reply here and keep the status current.
        </p>
        {loading ? (
          <p className="mt-3 text-sm text-text-secondary">Loading…</p>
        ) : requests.length === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">No requests yet.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {requests.map((r) => {
              const d = draft[r.id] ?? { status: r.status, priority: r.priority, ownerNote: r.ownerNote ?? "" }
              return (
                <li key={r.id} className="rounded-xl border border-border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text-primary">{r.title}</p>
                      <p className="text-xs text-text-secondary">
                        {r.tenant.user.firstName} {r.tenant.user.lastName} · {r.tenant.propertyUnit.property.title} ·{" "}
                        {r.tenant.propertyUnit.label ?? r.tenant.propertyUnit.configuration} ·{" "}
                        {new Date(r.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="rounded-full bg-surface-secondary px-2.5 py-1 text-xs font-medium text-text-secondary">
                      {r.status}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm text-text-secondary">{r.description}</p>

                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <label className="text-xs">
                      <span className="text-text-secondary">Status</span>
                      <select
                        value={d.status}
                        onChange={(e) => setDraft({ ...draft, [r.id]: { ...d, status: e.target.value } })}
                        className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
                      >
                        {statuses.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
                      </select>
                    </label>
                    <label className="text-xs">
                      <span className="text-text-secondary">Priority</span>
                      <select
                        value={d.priority}
                        onChange={(e) => setDraft({ ...draft, [r.id]: { ...d, priority: e.target.value } })}
                        className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
                      >
                        {priorities.map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </label>
                    <div className="flex items-end">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => save(r.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-primary-600 px-3 py-2 text-xs font-medium text-white hover:bg-primary-700 disabled:opacity-50"
                      >
                        <Check size={14} /> Save
                      </button>
                    </div>
                    <label className="text-xs sm:col-span-3">
                      <span className="text-text-secondary">Reply to the tenant</span>
                      <textarea
                        rows={2}
                        value={d.ownerNote}
                        onChange={(e) => setDraft({ ...draft, [r.id]: { ...d, ownerNote: e.target.value } })}
                        placeholder="For example: the plumber comes on Friday."
                        className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm"
                      />
                    </label>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
