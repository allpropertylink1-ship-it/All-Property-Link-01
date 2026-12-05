"use client"

import Link from "next/link"
import { useAuth } from "@/lib/auth-context"
import { OdometerNumber } from "@/components/ui/odometer-number"

const STATS = [
  { value: 0, label: "Trade listings", weight: "md" as const },
  { value: 0, label: "Service listings", weight: "md" as const },
  { value: 0, label: "Properties listed", weight: "lg" as const },
] as const

export function ProviderCTASection({
  fundiCount,
  providerCount,
  propertyCount,
}: {
  fundiCount: number
  providerCount: number
  propertyCount: number
}) {
  const { user } = useAuth()
  const ctaHref = user ? "/dashboard/listings/new" : "/auth/login?return=/dashboard/listings/new"

  const stats = [
    { ...STATS[0], value: fundiCount },
    { ...STATS[1], value: providerCount },
    { ...STATS[2], value: propertyCount },
  ]

  return (
    <section aria-labelledby="home-provider-cta-heading" className="border-t border-border bg-surface">
      <div className="container mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16 items-center">
          <div className="max-w-xl">
            <h2
              id="home-provider-cta-heading"
              className="font-heading text-2xl font-semibold tracking-tight text-primary sm:text-3xl"
            >
              Turn your service or skill into income.
            </h2>
            <p className="mt-4 max-w-xl text-text-secondary font-heading text-sm leading-relaxed sm:text-base">
              {fundiCount > 0 || providerCount > 0 ? (
                <>
                  Join{" "}
                  <span className="font-semibold text-primary">
                    {fundiCount} trade listing{fundiCount === 1 ? "" : "s"}
                  </span>{" "}
                  {fundiCount > 0 && providerCount > 0 && " and "}
                  <span className="font-semibold text-primary">
                    {providerCount} service listing{providerCount === 1 ? "" : "s"}
                  </span>{" "}
                  on All Property Link and get hired fast.
                </>
              ) : (
                "Be among the first to earn on All Property Link. Free to join — pay only when you get hired."
              )}
            </p>
            <Link
              href={ctaHref}
              className="mt-6 inline-flex min-h-touch items-center justify-center rounded-xl bg-accent-500 px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-accent-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-200 focus-visible:ring-offset-2"
            >
              Start earning today
            </Link>
          </div>
          <div className="relative">
            {/* Stat strip — same dark primary surface as the CTA section below. */}
            <div className="relative overflow-hidden rounded-xl bg-primary border border-primary-700 shadow-lg">
              {/* Single deliberate accent glow — R-13 dose cap: one element only. */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -bottom-10 h-64 w-64 rounded-full bg-accent-500/10 blur-[40px]"
              />
              <div className="relative z-10 flex divide-x divide-primary-600 px-4 py-6 sm:px-6 sm:py-8">
                {stats.map((s) => {
                  const flex = s.weight === "lg" ? "flex-2" : "flex-1"
                  const size = s.weight === "lg" ? "text-4xl" : "text-3xl"
                  return (
                    <div
                      key={s.label}
                      role="listitem"
                      aria-label={`${s.label}: ${s.value}`}
                      className={`flex flex-col items-center ${flex} px-3 sm:px-4`}
                    >
                      <div className={`font-display font-bold text-white ${size} leading-none`}>
                        <OdometerNumber value={s.value} duration={1200} stagger={60} />
                      </div>
                      <div className="mt-2 text-[0.625rem] font-semibold uppercase tracking-wider text-primary-100 sm:text-sm">
                        {s.label}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
