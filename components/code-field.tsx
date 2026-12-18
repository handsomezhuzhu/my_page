"use client"

import { useEffect, useRef } from "react"
import { animate, clamp, noise, smooth } from "@/lib/ascii"
import { createCodeRenderer, stacked, words } from "@/lib/code-renderer"

type Edge = "enter" | "orbit" | "paper"

export function CodeEdge({ to = "enter" }: { to?: Edge }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const above = to === "enter" ? "#f0ede6" : to === "paper" ? "#232323" : "#191919"
    const below = to === "enter" ? "#191919" : to === "paper" ? "#f0ede6" : "#232323"
    return animate(canvas, (w, h, t, reduced) => {
      ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
      ctx.clearRect(0, 0, w, h)
      const dx = w < 900 ? 6 : 7.5
      const dy = Math.min(h / 8, dx * 1.86)
      const count = Math.ceil(h / 2 / dy)
      ctx.font = "bold " + Math.round(dx * 1.46) + 'px Consolas, monospace'
      const tick = Math.floor(t * 5)
      const progress = reduced ? 0 : canvas.getBoundingClientRect().top / innerHeight
      const phase = t * .6 + progress * 4
      for (let col = 0; col * dx < w; col++) {
        const x = col * dx
        const edge = count * (.149 * Math.sin(x / 54 + phase) + .077 * Math.sin(x / 21 - phase * .74)
          + .065 * Math.sin(x / 116 + phase * 2) + (noise(Math.floor(col / 3)) - .5) * .23)
        for (let row = -count; row < count; row++) {
          const id = col * 263 + row + count
          const d = row + .5 - edge
          const bottom = d + (noise(id * 151 + tick) - .5) * 2.65 > 0
          const y = h * .5 + row * dy
          const falloff = clamp(1 - Math.abs(d) / (count * .82))
          // Fade out the larger letters underneath the small edge type.
          // A cell changing sides must occlude its old colour completely.
          const changed = bottom !== (row >= 0)
          if (changed || falloff > 0) {
            ctx.fillStyle = bottom ? below : above
            ctx.globalAlpha = changed ? 1 : smooth(falloff * 1.35)
            ctx.fillRect(x, y, dx + .6, dy + .6)
            ctx.globalAlpha = 1
          }
          if (noise(id * 31) > falloff ** 1.85) continue
          const paper = (to === "enter" && !bottom) || (to === "paper" && bottom)
          ctx.fillStyle = paper ? "#191919" : "#f0ede6"
          ctx.globalAlpha = smooth(falloff)
          ctx.fillText(words[(Math.abs(row * 47) + col + tick) % words.length], x, y + dy * .8)
          ctx.globalAlpha = 1
        }
      }
    }, 24)
  }, [to])
  return <canvas className={to === "orbit" ? "edge bottom" : "edge"} ref={ref} aria-hidden="true" />
}

export function CodeField() {
  const field = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = field.current!
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const renderer = createCodeRenderer(ctx)
    const chapters = canvas.closest(".features")!.querySelector<HTMLElement>(".chapters")!
    const sections = Array.from(chapters.querySelectorAll("section"))
    const hint = canvas.parentElement!.querySelector<HTMLElement>(".hint")!
    let pointer: { x: number; y: number } | null = null
    function move(e: PointerEvent) {
      if (e.pointerType === "touch") return
      pointer = { x: e.clientX, y: e.clientY }
    }
    function leave() {
      pointer = null
      hint.hidden = true
    }
    function click(e: MouseEvent) {
      const box = canvas.getBoundingClientRect()
      renderer.burst(e.clientX - box.left, e.clientY - box.top)
    }
    function focus(e: FocusEvent) {
      if (e.target instanceof HTMLAnchorElement && e.target.matches(":focus-visible")) {
        previous = -1
        e.target.closest("section")?.scrollIntoView({ behavior: "instant" })
      }
    }
    chapters.addEventListener("focusin", focus)
    canvas.addEventListener("pointermove", move)
    canvas.addEventListener("pointerleave", leave)
    canvas.addEventListener("pointercancel", leave)
    canvas.addEventListener("click", click)
    window.addEventListener("blur", leave)
    let previous = -1, position = -1, speed = 0
    let lastLayout = ""
    const stop = animate(canvas, (w, h, time, reduced) => {
      const box = canvas.getBoundingClientRect()
      const first = sections[0].getBoundingClientRect()
      const goal = -first.top / first.height
      const compact = stacked(w, h)
      const inside = Math.max(0, Math.min(sections.length - 1, goal))
      // On phones the two titles occupy the same slot. Complete the
      // hand-off even when a swipe ends exactly between chapters.
      const target = compact && inside === goal ? Math.round(goal) : goal
      const dt = time - previous
      previous = time
      // Keep natural scrolling. The artwork follows with a short inertial
      // catch-up, also when the user changes direction mid-transition.
      if (reduced || dt > .25 || dt <= 0 || Math.abs(target - position) > 1.3) {
        position = target
        speed = 0
      } else {
        const delta = target - position
        const limit = compact ? dt * 2.5 : Infinity
        const step = Math.sign(delta) * Math.min(limit, Math.abs(delta) * (1 - Math.exp(-dt * 13)))
        position = Math.abs(delta) < .001 ? target : position + step
        speed += (step / dt - speed) * (1 - Math.exp(-dt * 12))
      }
      const title = compact && inside === goal ? position : goal
      const layout = [w, h, goal, title, reduced].join("/")
      if (layout !== lastLayout) {
        lastLayout = layout
        sections.forEach((section, i) => {
          const distance = title - i
          const enter = compact ? smooth((distance + .78) / .56) : smooth((distance + .82) / .41)
          const leave = compact ? smooth((distance - .22) / .56) : smooth((distance - .39) / .41)
          // In portrait, keep the incoming heading above the art. The
          // two captions hand off halfway through each swipe.
          const drift = compact ? 100 * (inside - i) : 31 * distance
          const offstage = compact ? Math.abs(distance) > .5 : enter < .1 || leave > .9
          section.toggleAttribute("data-offstage", !reduced && offstage)
          section.style.setProperty("--enter", String(reduced ? 1 : enter))
          section.style.setProperty("--leave", String(reduced ? 0 : leave))
          section.style.setProperty("--drift", (reduced ? 0 : Math.max(-100, Math.min(100, drift))) + "svh")
        })
      }
      const local = !reduced && pointer ? { x: pointer.x - box.left, y: pointer.y - box.top } : null
      if (local) {
        hint.style.left = Math.min(w - 55, local.x + 20) + "px"
        hint.style.top = Math.min(h - 28, local.y + 20) + "px"
      }
      hint.hidden = !local || local.y < 0 || local.y > h
      renderer.render({ w, h, time, position: reduced ? Math.round(position) : position, speed, pointer: local })
    }, 60)
    return () => {
      stop()
      chapters.removeEventListener("focusin", focus)
      canvas.removeEventListener("pointermove", move)
      canvas.removeEventListener("pointerleave", leave)
      canvas.removeEventListener("pointercancel", leave)
      canvas.removeEventListener("click", click)
      window.removeEventListener("blur", leave)
    }
  }, [])

  return (
    <div className="field">
      <canvas ref={field} aria-hidden="true" />
      <span className="hint" aria-hidden="true" hidden>CLICK</span>
    </div>
  )
}
