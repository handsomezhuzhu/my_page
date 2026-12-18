"use client"

import { useEffect, useRef, useState } from "react"

const LINE_1 = Array.from("同是天涯淪落人")
const LINE_2 = Array.from("相逢何必曾相識")
const CITE_CHARS = Array.from("白居易·琵琶行")
const TOTAL_POEM = LINE_1.length + LINE_2.length

export function VerseTypewriter() {
  const ref = useRef<HTMLElement>(null)
  const [typed, setTyped] = useState(0)
  const [citeCount, setCiteCount] = useState(0)
  const [phase, setPhase] = useState<"idle" | "typing" | "pause" | "done">("idle")

  useEffect(() => {
    const section = ref.current!
    const motion = matchMedia("(prefers-reduced-motion: reduce)")
    const timers: number[] = []

    function clearTimers() {
      while (timers.length) window.clearTimeout(timers.pop())
    }

    function showAll() {
      clearTimers()
      setTyped(TOTAL_POEM)
      setCiteCount(CITE_CHARS.length)
      setPhase("done")
    }

    function reset() {
      clearTimers()
      setTyped(0)
      setCiteCount(0)
      setPhase("idle")
    }

    function startTyping() {
      clearTimers()
      if (motion.matches) {
        showAll()
        return
      }
      setTyped(0)
      setCiteCount(0)
      setPhase("pause")

      // Natural rhythmic typewriter cadence: line 1 -> poetic breath -> line 2 -> attribution.
      let elapsed = 160
      for (let i = 1; i <= TOTAL_POEM; i++) {
        const atLineBreak = i === LINE_1.length + 1
        if (atLineBreak) {
          timers.push(window.setTimeout(() => setPhase("pause"), elapsed))
          elapsed += 320
        }
        const stepDelay = i === 1 ? 0 : (92 + ((i * 37) % 34))
        elapsed += stepDelay
        const count = i
        timers.push(window.setTimeout(() => {
          setPhase("typing")
          setTyped(count)
        }, elapsed))
      }

      elapsed += 180
      timers.push(window.setTimeout(() => setPhase("done"), elapsed))

      // Gently type the author & source underneath once the verse lands.
      elapsed += 120
      for (let j = 1; j <= CITE_CHARS.length; j++) {
        elapsed += j === 1 ? 0 : 54
        const c = j
        timers.push(window.setTimeout(() => setCiteCount(c), elapsed))
      }
    }

    let lastState = ""
    function sync() {
      const stage = section.parentElement
      const pinned = stage ? getComputedStyle(stage).position === "sticky" : false
      const state = motion.matches || !pinned ? "static" : (section.dataset.active ?? "")
      if (state === lastState) return
      lastState = state
      if (state === "static") showAll()
      else if (state === "true") startTyping()
      else reset()
    }

    const observer = new MutationObserver(sync)
    observer.observe(section, { attributes: true, attributeFilter: ["data-active"] })
    const resize = new ResizeObserver(sync)
    if (section.parentElement) resize.observe(section.parentElement)
    motion.addEventListener("change", sync)
    sync()

    return () => {
      clearTimers()
      observer.disconnect()
      resize.disconnect()
      motion.removeEventListener("change", sync)
    }
  }, [])

  const showStartCursor = phase !== "idle" && typed === 0
  const showLine2StartCursor = phase === "pause" && typed === LINE_1.length
  const cursorIdle = phase === "pause" || phase === "done"

  return (
    <section
      ref={ref}
      className="verse"
      aria-label="同是天涯淪落人，相逢何必曾相識"
      data-cursor-idle={cursorIdle ? "true" : undefined}
    >
      <figure className="verse-inner">
        <blockquote aria-label="同是天涯淪落人，相逢何必曾相識">
          <span
            className="type-line"
            data-cursor-start={showStartCursor ? "true" : undefined}
          >
            {LINE_1.map((ch, i) => {
              const visible = typed > i
              const isHead = typed === i + 1 && !showLine2StartCursor
              return (
                <span
                  key={i}
                  className="type-char"
                  aria-hidden="true"
                  data-typed={visible ? "true" : undefined}
                  data-head={isHead ? "true" : undefined}
                >
                  {ch}
                </span>
              )
            })}
          </span>
          <span
            className="type-line"
            data-cursor-start={showLine2StartCursor ? "true" : undefined}
          >
            {LINE_2.map((ch, i) => {
              const globalIdx = LINE_1.length + i
              const visible = typed > globalIdx
              const isHead = typed === globalIdx + 1
              return (
                <span
                  key={i}
                  className="type-char"
                  aria-hidden="true"
                  data-typed={visible ? "true" : undefined}
                  data-head={isHead ? "true" : undefined}
                >
                  {ch}
                </span>
              )
            })}
          </span>
        </blockquote>
        <figcaption>
          <cite
            aria-label="白居易 · 琵琶行"
            data-shown={citeCount > 0 ? "true" : undefined}
          >
            {CITE_CHARS.map((ch, i) => (
              <span
                key={i}
                className="cite-char"
                aria-hidden="true"
                data-typed={citeCount > i ? "true" : undefined}
              >
                {ch === " " ? "\u00a0" : ch}
              </span>
            ))}
          </cite>
        </figcaption>
      </figure>
    </section>
  )
}
