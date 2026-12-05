"use client"

import { useEffect, useRef, type CSSProperties } from "react"

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]

/**
 * Digit-wheel counter. Renders the final value on the server (and with JS
 * disabled); once scrolled into view each wheel rolls from 0 to its target,
 * right to left. Fully suppressed under prefers-reduced-motion.
 */
export function OdometerNumber({
  value,
  duration = 1400,
  stagger = 80,
  className = "",
}: {
  value: number
  duration?: number
  stagger?: number
  className?: string
}) {
  const rootRef = useRef<HTMLSpanElement>(null)
  const label = new Intl.NumberFormat("en-US").format(value)
  const chars = Array.from(label)
  const digitChars = chars.filter((char) => /\d/.test(char))

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return

    const strips = Array.from(root.querySelectorAll<HTMLElement>(".odometer__strip"))
    if (strips.length === 0) return

    let started = false
    let raf = 0

    // Hide the resting digits until the roll starts so the reset to zero is
    // never visible. Without JS the track stays visible with the final value.
    root.dataset.odometer = "armed"

    const play = () => {
      if (started) return
      started = true

      for (const strip of strips) {
        strip.style.transition = "none"
        strip.style.transform = "translateY(0)"
      }
      // Force a style flush, then hand control back to the CSS transition.
      void root.offsetHeight

      raf = requestAnimationFrame(() => {
        root.dataset.odometer = "run"
        for (const strip of strips) {
          strip.style.transition = ""
          strip.style.transform = ""
        }
      })
    }

    if (!("IntersectionObserver" in window)) {
      play()
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect()
          play()
        }
      },
      { threshold: 0, rootMargin: "0px 0px -12% 0px" }
    )
    observer.observe(root)

    return () => {
      observer.disconnect()
      cancelAnimationFrame(raf)
      // If a value change interrupts a roll, don't leave the wheels pinned
      // at zero — drop the inline override so CSS shows the new final digit.
      for (const strip of strips) {
        strip.style.transition = ""
        strip.style.transform = ""
      }
    }
  }, [value, duration, stagger])

  return (
    <span ref={rootRef} className={`odometer ${className}`.trim()}>
      <span className="sr-only">{label}</span>
      <span className="odometer__track" aria-hidden="true">
        {chars.map((char, index) => {
          if (!/\d/.test(char)) {
            return (
              <span key={`sep-${index}`} className="odometer__sep">
                {char}
              </span>
            )
          }

          const digitIndex = chars
            .slice(0, index)
            .filter((c) => /\d/.test(c)).length
          const delay = (digitChars.length - 1 - digitIndex) * stagger

          return (
            <span key={`digit-${index}`} className="odometer__digit">
              <span
                className="odometer__strip"
                style={{
                  "--o-digit": String(Number(char)),
                  "--o-duration": `${duration}ms`,
                  "--o-delay": `${delay}ms`,
                } as CSSProperties}
              >
                {DIGITS.map((digit) => (
                  <span key={digit} className="odometer__cell">
                    {digit}
                  </span>
                ))}
              </span>
            </span>
          )
        })}
      </span>
    </span>
  )
}
