/* eslint-disable @next/next/no-img-element */
"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { ChevronLeft, ChevronRight, X, Expand } from "@/components/ui/icons";
import { PLACEHOLDER_GALLERY } from "@/lib/placeholders";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { resolveImageUrl, toThumbUrl } from "@/lib/images";

interface Props {
  images: string[];
  title: string;
}

export function PropertyGallery({ images: rawImages, title }: Props) {
  // Absolutize DB-relative /uploads/* paths (cPanel migration safety)
  const images = (rawImages || []).map((u) => resolveImageUrl(u)).filter((u): u is string => !!u);
  const [current, setCurrent] = useState(0);
  const [showLightbox, setShowLightbox] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [paused, setPaused] = useState(false);
  const [touchStart, setTouchStart] = useState<number | null>(null);

  const goTo = useCallback((i: number) => {
    setCurrent(i);
  }, []);

  const next = useCallback(() => {
    setCurrent((p) => (p + 1) % images.length);
  }, [images.length]);

  const prev = useCallback(() => {
    setCurrent((p) => (p - 1 + images.length) % images.length);
  }, [images.length]);

  const openLightbox = useCallback((i: number) => {
    setLightboxIndex(i);
    setShowLightbox(true);
    setPaused(true);
  }, []);

  const lbNext = useCallback(() => {
    setLightboxIndex((p) => (p + 1) % images.length);
  }, [images.length]);

  const lbPrev = useCallback(() => {
    setLightboxIndex((p) => (p - 1 + images.length) % images.length);
  }, [images.length]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    setTouchStart(e.touches[0].clientX);
  }, []);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (touchStart === null) return;
    const touchEnd = e.changedTouches[0].clientX;
    const diff = touchStart - touchEnd;
    if (Math.abs(diff) > 50) {
      if (diff > 0) next();
      else prev();
    }
    setTouchStart(null);
  }, [touchStart, next, prev]);

  useEffect(() => {
    if (images.length <= 1 || paused) return;
    timerRef.current = setInterval(next, 5000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [images.length, paused, next]);

  useEffect(() => {
    if (!showLightbox) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "ArrowRight") lbNext();
      if (e.key === "ArrowLeft") lbPrev();
      if (e.key === "Escape") setShowLightbox(false);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [showLightbox, lbNext, lbPrev]);

  if (images.length === 0) return null;

  return (
    <>
      <div
        className="rounded-xl bg-surface-secondary p-3 sm:p-4"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Main image — 4:3 on mobile, 16:9 on tablet, compact capped strip on desktop
            so the viewer stays small and the full photo stays visible. */}
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg sm:aspect-video lg:aspect-auto lg:h-[380px] xl:h-[420px]">
          <div className="relative h-full w-full">
            <button type="button" onClick={() => openLightbox(current)} className="relative block h-full w-full" aria-label="View image full-screen">
              <img
                src={images[current]}
                alt={`${title} — image ${current + 1} of ${images.length}`}
                className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300"
                loading="lazy"
                decoding="async"
                onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER_GALLERY }}
              />
            </button>
          </div>

{/* Hover overlay with actions */}
          <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity hover:opacity-100">
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); prev(); }}
              className="pointer-events-auto absolute left-2 top-1/2 -translate-y-1/2 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-black/45 text-white transition-colors hover:bg-black/65"
              aria-label="Previous image"
            >
              <ChevronLeft size={22} />
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); next(); }}
              className="pointer-events-auto absolute right-2 top-1/2 -translate-y-1/2 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-black/45 text-white transition-colors hover:bg-black/65"
              aria-label="Next image"
            >
              <ChevronRight size={22} />
            </button>
          </div>

          {/* Always-visible controls */}
          <span className="absolute bottom-2 left-2 rounded-md bg-black/55 px-2 py-0.5 text-xs font-medium text-white">
            {current + 1} / {images.length}
          </span>
          <button
            type="button"
            onClick={() => openLightbox(current)}
            className="absolute bottom-2 right-2 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md bg-black/55 text-white transition-colors hover:bg-black/75"
            aria-label="View full-screen"
          >
            <Expand size={14} />
          </button>

          {/* Always-visible arrows on mobile */}
          <div className="sm:hidden">
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); prev(); }}
              className="absolute left-1 top-1/2 -translate-y-1/2 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-black/45 text-white"
              aria-label="Previous image"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); next(); }}
              className="absolute right-1 top-1/2 -translate-y-1/2 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-black/45 text-white"
              aria-label="Next image"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

        {/* Thumbnails */}
        {images.length > 1 && (
          <div className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5 [-webkit-overflow-scrolling:touch]">
            {images.map((url, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goTo(i)}
                style={{ width: 72, height: 54 }}
                className={`relative shrink-0 overflow-hidden rounded-md border-2 transition-all ${
                  i === current
                    ? "border-primary-500 ring-1 ring-primary-500"
                    : "border-transparent opacity-55 hover:opacity-100"
                }`}
                aria-label={`View image ${i + 1}`}
              >
                <img src={toThumbUrl(url)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = "none" }} />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      <Dialog open={showLightbox} onOpenChange={setShowLightbox}>
      <DialogContent
            className="fixed inset-0 z-50 flex h-[100dvh] max-h-[100dvh] w-full max-w-none translate-x-0 translate-y-0 items-center justify-center bg-black/90 p-0 pt-[env(safe-area-inset-top)] text-white ring-0 sm:max-w-none"
            showCloseButton={false}
          >
            <DialogTitle className="sr-only">{title} — image {lightboxIndex + 1} of {images.length}</DialogTitle>

            <button
              type="button"
              onClick={() => setShowLightbox(false)}
              className="absolute right-4 top-4 z-10 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-black/70"
              aria-label="Close"
            >
              <X size={22} />
            </button>

            <span className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 rounded-md bg-black/50 px-3 py-1.5 text-sm font-medium text-white">
              {lightboxIndex + 1} / {images.length}
            </span>

            <button
              type="button"
              onClick={lbPrev}
              className="absolute left-3 top-1/2 -translate-y-1/2 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-black/40 text-white transition-colors hover:bg-black/60"
              aria-label="Previous image"
            >
              <ChevronLeft size={28} />
            </button>
            <button
              type="button"
              onClick={lbNext}
              className="absolute right-3 top-1/2 -translate-y-1/2 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-black/40 text-white transition-colors hover:bg-black/60"
              aria-label="Next image"
            >
              <ChevronRight size={28} />
            </button>

            <div className="flex h-full w-full items-center justify-center p-4">
              <img
                src={images[lightboxIndex]}
                alt={`${title} — image ${lightboxIndex + 1}`}
                className="max-h-full max-w-full rounded-lg object-contain"
                onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER_GALLERY }}
              />
            </div>
          </DialogContent>
        </Dialog>
    </>
  );
}
