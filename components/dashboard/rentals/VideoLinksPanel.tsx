"use client"

import { useCallback, useEffect, useState } from "react"
import { api } from "@/lib/api-client"
import { FormBanner } from "@/components/shared/FormFeedback"
import { Camera } from "@/components/ui/icons"

interface UnitRow {
  id: string
  label: string | null
  configuration: string
  videoUrl: string | null
  videoStatus: string
  property: { title: string }
}

const tone: Record<string, string> = {
  APPROVED: "bg-green-50 text-green-700",
  PENDING_REVIEW: "bg-amber-50 text-amber-700",
  REJECTED: "bg-red-50 text-red-700",
  ARCHIVED: "bg-surface-secondary text-text-secondary",
}

export function VideoLinksPanel() {
  const [units, setUnits] = useState<UnitRow[]>([])
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState<{ variant: "error" | "success"; message: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState<Record<string, string>>({})

  const load = useCallback(async () => {
    setLoading(true)
    const res = await api.get<{ units: UnitRow[] }>("/api/unit-videos")
    if (res.data?.units) {
      setUnits(res.data.units)
      setDraft(Object.fromEntries(res.data.units.map((u) => [u.id, u.videoUrl ?? ""])))
    }
    if (res.error) setFeedback({ variant: "error", message: res.error })
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function save(id: string) {
    setBusy(true)
    setFeedback(null)
    const res = await api.put(`/api/unit-videos/${id}`, { videoUrl: (draft[id] ?? "").trim() })
    if (res.error) setFeedback({ variant: "error", message: res.error })
    else {
      setFeedback({ variant: "success", message: "Link saved. It shows after an admin checks it." })
      await load()
    }
    setBusy(false)
  }

  return (
    <div className="space-y-6">
      {feedback && <FormBanner variant={feedback.variant}>{feedback.message}</FormBanner>}

      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="font-heading text-base font-semibold text-text-primary">Unit video walkthroughs</h2>
        <p className="mt-1 text-sm text-text-secondary">
          Paste a YouTube or Vimeo link for a unit. An admin checks the link before a tenant sees it.
        </p>
        {loading ? (
          <p className="mt-3 text-sm text-text-secondary">Loading…</p>
        ) : units.length === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">You have no units yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {units.map((u) => (
              <li key={u.id} className="rounded-xl border border-border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-text-primary">
                    {u.property.title} · {u.label ?? u.configuration}
                  </p>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${tone[u.videoStatus] ?? "bg-surface-secondary text-text-secondary"}`}>
                    {u.videoStatus.replace(/_/g, " ").toLowerCase()}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <input
                    type="url"
                    value={draft[u.id] ?? ""}
                    onChange={(e) => setDraft({ ...draft, [u.id]: e.target.value })}
                    placeholder="https://youtu.be/…"
                    className="min-w-0 flex-1 rounded-lg border border-border px-3 py-2 text-sm"
                  />
                  <button type="button" disabled={busy} onClick={() => save(u.id)} className="inline-flex items-center gap-1 rounded-lg bg-primary-600 px-3 py-2 text-xs font-medium text-white hover:bg-primary-700 disabled:opacity-50">
                    <Camera size={14} /> Save link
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
