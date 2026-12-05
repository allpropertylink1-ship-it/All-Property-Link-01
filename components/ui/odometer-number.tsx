"use client"

import { useEffect, useRef } from "react"

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]

/**
 * Digit-wheel counter. Renders the final value on the server (and with JS
 * disabled); once scrolled into view each wheel rolls from 0 up to its target,
 * right to left. Replays on every fresh scroll into the section.
 *
 * The wheel transform is set as an inline em value (not a calc() custom
 * property) so it resolves in every browser without getComputedStyle.
 */
export function OdometerNumber({
  value,
  duration = 1200,
  stagger = 60,
  className = "",
}: {
  value: number
  duration?: number
  stagger?: number
  className?: string
}) {
  const rootRef = useRef<HTMLSpanElement>(null)
  // Whether the wheels have played for the current visible stretch; resets
  // when the section leaves the viewport so the effect replays on re-entry.
  const played = useRef(false)
  const raf = useRef(0)

  const label = new Intl.NumberFormat("en-US").format(value)
  const chars = Array.from(label)
  const digitChars = chars.filter((char) => /\d/.test(char))

  /**
   * Reset every wheel to the top (digit 0), flush, then transition each wheel
   * to its final digit. The inline transform is what the CSS transition
   * animates, so no calc() custom property is needed.
   */
  const play = () => {
    const root = rootRef.current
    if (!root) return
    const strips = Array.from(root.querySelectorAll<HTMLElement>(".odometer__strip"))
    if (strips.length === 0) return

    strips.forEach((strip, i) => {
      const digit = Number(digitChars[digitChars.length - 1 - i])
      strip.style.transition = "none"
      strip.style.transform = "translateY(0)"
    })

    // Commit the reset before re-enabling the transition.
    void root.offsetHeight

    requestAnimationFrame(() => {
      strips.forEach((strip, i) => {
        const digit = Number(digitChars[digitChars.length - 1 - i])
        strip.style.transition = `transform ${duration}ms cubic-bezier(0.22, 1, 0.36, 1) ${
          i * stagger
        }ms`
        strip.style.transform = `translateY(${-digit}em)`
      })
    })
  }

  // Throttled scroll listener (one rAF per frame) — replays on every fresh
  // scroll into the section.
  const check = () => {
    const root = rootRef.current
    if (!root) return
    const r = root.getBoundingClientRect()
    const now = r.top < window.innerHeight && r.bottom > 0
    if (now && !played.current) {
      played.current = true
      play()
    }
    if (!now) {
      played.current = false
    }
  }

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return

    // Handles the section already being in view on mount.
    check()

    const onScroll = () => {
      cancelAnimationFrame(raf.current)
      raf.current = requestAnimationFrame(check)
    }

    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      cancelAnimationFrame(raf.current)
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

          const digit = Number(char)

          return (
            <span key={`digit-${index}`} className="odometer__digit">
              <span
                className="odometer__strip"
                style={{ transform: `translateY(${-digit}em)` } as React.CSSProperties}
              >
                {DIGITS.map((d) => (
                  <span key={d} className="odometer__cell">
                    {d}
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
