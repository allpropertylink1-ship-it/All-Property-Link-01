import type { Metadata } from "next";
import { RequestDetailClient } from "@/components/requests/RequestDetailClient";

export const metadata: Metadata = {
  title: "Property Request",
  description: "View a property request and reply with a matching listing on All Property Link.",
};

export default function RequestDetailPage({ params }: { params: { slug: string } }) {
  return <RequestDetailClient slug={params.slug} />;
}
