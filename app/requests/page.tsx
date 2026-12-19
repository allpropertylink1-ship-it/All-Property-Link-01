import type { Metadata } from "next";
import { RequestsBrowseClient } from "@/components/requests/RequestsBrowseClient";

export const metadata: Metadata = {
  title: "Property Requests — What Buyers & Tenants Are Looking For",
  description:
    "Browse open property requests from buyers and tenants in Kenya. Owners and agents can reply with matching listings.",
  alternates: { canonical: "/requests" },
};

export default function RequestsPage() {
  return <RequestsBrowseClient />;
}
