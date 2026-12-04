import Link from "next/link";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  basePath?: string;
  searchParams?: Record<string, string | undefined>;
  onChange?: (page: number) => void;
}

export function Pagination({ currentPage, totalPages, basePath = "", searchParams = {}, onChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  function href(page: number) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
      if (value && key !== "page") params.set(key, value);
    }
    if (page > 1) params.set("page", String(page));
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  }

  const CHUNK_SIZE = 10;
  const chunkIndex = Math.ceil(currentPage / CHUNK_SIZE);
  const chunkStart = (chunkIndex - 1) * CHUNK_SIZE + 1;
  const chunkEnd = Math.min(chunkIndex * CHUNK_SIZE, totalPages);

  const pages: (number | string)[] = [];

  // Previous chunk range (e.g. "1 to 10") when not on the first chunk
  if (chunkIndex > 1) {
    const prevChunkEnd = (chunkIndex - 1) * CHUNK_SIZE;
    pages.push(`${chunkStart - CHUNK_SIZE} to ${prevChunkEnd}`);
  }

  // Every page in the current chunk individually
  for (let i = chunkStart; i <= chunkEnd; i++) {
    pages.push(i);
  }

  // Next chunk range (e.g. "21 to 30") when there are more pages ahead
  const nextChunkStart = chunkEnd + 1;
  if (nextChunkStart < totalPages) {
    const nextChunkEnd = Math.min(nextChunkStart + CHUNK_SIZE - 1, totalPages);
    pages.push(`${nextChunkStart} to ${nextChunkEnd}`);
  }

  // Last page, unless it's already shown in the current chunk
  if (chunkEnd < totalPages) {
    pages.push(totalPages);
  }

  const rangeClass =
    "touch-target inline-flex h-10 items-center justify-center rounded-lg text-sm font-medium transition-colors border border-border bg-surface text-text-primary hover:bg-surface-secondary whitespace-nowrap min-w-[64px] px-3 py-2";

  const edgeClass =
    "touch-target inline-flex items-center justify-center rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-surface-secondary disabled:opacity-40";
  const pageClass = (active: boolean) =>
    `touch-target inline-flex h-10 w-10 items-center justify-center rounded-lg text-sm font-medium transition-colors ${
      active ? "bg-primary-500 text-white" : "border border-border bg-surface text-text-primary hover:bg-surface-secondary"
    }`;

  return (
    <>
      <span
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        Page {currentPage} of {totalPages}
      </span>
      <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
      {currentPage > 1 &&
        (onChange ? (
          <button type="button" onClick={() => onChange(currentPage - 1)} className={edgeClass}>
            Previous
          </button>
        ) : (
          <Link href={href(currentPage - 1)} className={edgeClass}>
            Previous
          </Link>
        ))}
      {pages.map((p, i) => {
        const isRange = typeof p === "string";
        const pageNum = isRange ? parseInt(p.split(" to ")[0], 10) : p;
        return isRange ? (
          <Link
            key={i}
            href={href(pageNum)}
            aria-current={pageNum === currentPage ? "page" : undefined}
            className={rangeClass}
          >
            {p}
          </Link>
        ) : onChange ? (
          <button
            type="button"
            key={i}
            aria-current={p === currentPage ? "page" : undefined}
            onClick={() => onChange(p)}
            className={pageClass(p === currentPage)}
          >
            {p}
          </button>
        ) : (
          <Link
            key={i}
            href={href(p)}
            aria-current={p === currentPage ? "page" : undefined}
            className={pageClass(p === currentPage)}
          >
            {p}
          </Link>
        );
      })}
      {currentPage < totalPages &&
        (onChange ? (
          <button type="button" onClick={() => onChange(currentPage + 1)} className={edgeClass}>
            Next
          </button>
        ) : (
          <Link href={href(currentPage + 1)} className={edgeClass}>
            Next
          </Link>
        ))}
      </nav>
    </>
  );
}
