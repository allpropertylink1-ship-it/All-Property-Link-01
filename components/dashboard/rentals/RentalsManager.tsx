"use client"

import { useState } from "react"
import { TenantsManager } from "@/components/dashboard/TenantsManager"
import { PaymentsPanel } from "./PaymentsPanel"
import { MaintenancePanel } from "./MaintenancePanel"
import { AnnouncementsPanel } from "./AnnouncementsPanel"
import { DocumentsPanel } from "./DocumentsPanel"
import { InspectionsPanel } from "./InspectionsPanel"
import { VacatePanel } from "./VacatePanel"
import { VideoLinksPanel } from "./VideoLinksPanel"

const tabs = [
  { id: "tenants", label: "Tenants & leases" },
  { id: "payments", label: "Payments" },
  { id: "maintenance", label: "Maintenance" },
  { id: "announcements", label: "Announcements" },
  { id: "documents", label: "Papers" },
  { id: "inspections", label: "Inspections" },
  { id: "vacate", label: "Vacate notices" },
  { id: "videos", label: "Video links" },
] as const

type TabId = (typeof tabs)[number]["id"]

export function RentalsManager() {
  const [tab, setTab] = useState<TabId>("tenants")

  return (
    <div className="space-y-6">
      <div role="tablist" aria-label="Rentals sections" className="-mx-1 flex gap-1 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${
              tab === t.id
                ? "bg-primary-600 text-white"
                : "border border-border bg-surface text-text-secondary hover:bg-surface-secondary"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "tenants" && <TenantsManager />}
      {tab === "payments" && <PaymentsPanel />}
      {tab === "maintenance" && <MaintenancePanel />}
      {tab === "announcements" && <AnnouncementsPanel />}
      {tab === "documents" && <DocumentsPanel />}
      {tab === "inspections" && <InspectionsPanel />}
      {tab === "vacate" && <VacatePanel />}
      {tab === "videos" && <VideoLinksPanel />}
    </div>
  )
}
