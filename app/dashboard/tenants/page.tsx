import Link from "next/link"
import { requireAuth } from "@/lib/auth-utils"
import { canListProperties, personaRedirectTarget } from "@/lib/persona"
import { redirect } from "next/navigation"
import { Building2 } from "@/components/ui/icons"
import { RentalsManager } from "@/components/dashboard/rentals/RentalsManager"

export const metadata = { title: "Tenants & Leases" }

export default async function TenantsPage() {
  const session = await requireAuth()
  const me = session.user as { authMethod?: string; primaryUserType?: string | null; userTypes?: string[] }

  const personaTarget = personaRedirectTarget(me)
  if (personaTarget) redirect(personaTarget)

  if (!canListProperties(me)) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Building2 size={48} className="text-muted mb-4" />
        <h2 className="font-heading text-xl font-bold text-text-primary mb-2">Access Restricted</h2>
        <p className="text-text-secondary mb-6 max-w-md">
          Only Property Owners and Agents can manage tenants.
        </p>
        <Link href="/dashboard" className="text-sm text-primary-600 hover:text-primary-700">
          Back to Dashboard
        </Link>
      </div>
    )
  }

  return <RentalsManager />
}
