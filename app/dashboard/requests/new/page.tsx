"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { RequestForm } from "@/components/requests/RequestForm";
import { ArrowLeft } from "@/components/ui/icons";

export default function NewRequestPage() {
  const router = useRouter();

  return (
    <div className="space-y-5">
      <div>
        <Link href="/dashboard/requests" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-700 hover:underline">
          <ArrowLeft size={15} /> My requests
        </Link>
        <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight text-text-primary">Post a property request</h1>
        <p className="mt-1 max-w-2xl text-sm text-text-secondary">
          Tell us what you are looking for. Your request appears on the public Requests page for 30 days.
          When a listing matches, we alert you by your chosen channels.
        </p>
      </div>
      <RequestForm
        mode="create"
        onSaved={(request) => router.push(`/dashboard/requests/${request.id}`)}
        onCancel={() => router.push("/dashboard/requests")}
      />
    </div>
  );
}
