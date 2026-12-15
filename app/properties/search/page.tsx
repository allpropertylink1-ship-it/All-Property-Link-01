import type { Metadata } from "next";
import SearchPageClient from "@/components/property/SearchPageClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search Properties in Kenya",
  description:
    "Search houses, apartments, land and commercial properties for sale or rent across Kenya on All Property Link.",
  alternates: { canonical: "/properties/search" },
};

type ParamValue = string | string[] | undefined;

interface Props {
  searchParams: { q?: ParamValue; city?: ParamValue; propertyType?: ParamValue; sort?: ParamValue; page?: ParamValue; minArea?: ParamValue; maxArea?: ParamValue };
}

// Duplicate query keys (e.g. ?minArea=&minArea=) arrive as arrays. Keep one
// non-empty string so the client never sends an array ("a,b") to the API.
function one(value: ParamValue): string | undefined {
  return Array.isArray(value) ? value.find((v) => v !== "") ?? "" : value;
}

export default function SearchPage({ searchParams }: Props) {
  const query = one(searchParams.q) || "";
  const pageRaw = one(searchParams.page);
  const page = pageRaw ? Number(pageRaw) : 1;
  return (
    <SearchPageClient
      q={query}
      city={one(searchParams.city)}
      propertyType={one(searchParams.propertyType)}
      sortParam={one(searchParams.sort)}
      currentPage={page}
      minArea={one(searchParams.minArea)}
      maxArea={one(searchParams.maxArea)}
    />
  );
}
