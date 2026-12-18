"use client"

import { useEffect, useRef } from "react"
import { animate, noise, smooth } from "@/lib/ascii"
import { createCodeRenderer, stacked } from "@/lib/code-renderer"
import { buildSkyline, paintSkylineDecor, seamTokens } from "@/lib/seam"
import { homeLinks } from "@/lib/home-links"
import { RollingText } from "./rolling-text"

type Edge = "enter" | "orbit" | "paper"

export function CodeEdge({ to = "enter" }: { to?: Edge }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const above = to === "enter" ? "#f0ede6" : to === "paper" ? "#232323" : "#191919"
    const below = to === "enter" ? "#191919" : to === "paper" ? "#f0ede6" : "#232323"
    const darkBelow = to !== "paper"
    const seed = to === "enter" ? 11 : to === "paper" ? 37 : 73

    return animate(canvas, (w, h, t, reduced) => {
      const ratio = canvas.width / w
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.clearRect(0, 0, w, h)

      const dx = w < 900 ? 6.5 : 8
      const dy = Math.min(h / 12, dx * 1.84)
      const cols = Math.ceil(w / dx)
      const amp = to === "orbit" ? (w < 900 ? 2.8 : 4.1) : (w < 900 ? 3.2 : 4.6)
      const progress = reduced ? 0 : canvas.getBoundingClientRect().top / Math.max(1, innerHeight)
      const phase = t * .28 + progress * 2.4
      const skyline = buildSkyline(cols, amp, phase, seed)
      const midY = h * .5

      // 1. Paint ONLY the stepped protrusions/notches crossing midY so the
      //    light section above (Links receipt) and the live dark ASCII matrix
      //    below remain completely transparent and unobstructed right up to the ridge.
      const seamTop = Math.floor(midY) - 1
      const seamBot = Math.ceil(midY) + 1
      for (let col = 0; col < cols; col++) {
        const ridgeY = Math.round(midY + skyline[col] * dy)
        const x = Math.floor(col * dx)
        const cw = Math.ceil(dx) + 1
        if (ridgeY < midY) {
          ctx.fillStyle = below
          ctx.fillRect(x, Math.max(0, ridgeY), cw, seamBot - Math.max(0, ridgeY))
        } else if (ridgeY > midY) {
          ctx.fillStyle = above
          ctx.fillRect(x, seamTop, cw, Math.min(h, ridgeY) - seamTop)
        }
      }

      // 2. Paint architectural boundary details.
      if (to === "orbit") {
        // Reference-style bold dark pixel mosaic blocks bridging the dark ASCII
        // showcase into the rotating orbital vortex so white arc letters peek
        // cleanly through the staggered rectangular cutouts.
        const tileH = Math.max(12, Math.round(dy * 1.15))
        const bandRows = Math.ceil((h * .36) / tileH)
        let bx = 0
        let bi = 0
        while (bx < w) {
          const bw = Math.round((w < 900 ? 22 : 34) + noise(bi * 37 + seed) * (w < 900 ? 44 : 78))
          const colIdx = Math.min(cols - 1, Math.floor((bx + bw * .5) / dx))
          const baseY = midY + skyline[colIdx] * dy
          for (let r = -bandRows; r <= bandRows; r++) {
            const cellId = bi * 131 + (r + 32) * 19
            const dist = Math.abs(r) / bandRows
            const chance = (1 - dist) ** 1.45 * .68
            if (noise(cellId) > chance) continue
            const y = Math.round(baseY + r * tileH)
            if (y < 0 || y + tileH > h) continue
            const toneRoll = noise(cellId + 7)
            ctx.fillStyle = r < 0
              ? (toneRoll > .45 ? "#262626" : "#1f1f1f")
              : (toneRoll > .35 ? "#191919" : "#2b2b2b")
            ctx.fillRect(bx, y, bw + 1, tileH + 1)
          }
          bx += bw
          bi++
        }
      } else {
        paintSkylineDecor({
          ctx, w, h, dx, dy, cols, midY, skyline,
          darkBelow,
          lightColor: "#f0ede6",
          darkColor: to === "paper" ? "#232323" : "#191919",
          lightInk: "#232323",
          darkInk: "#f0ede6",
          tokens: to === "paper"
            ? ["SIMON ZHU", "WWW.ZZH6.COM", "WWW.ZHUZIHAN.COM", "CODE & WORDS", "EST. 2025", "EMAIL", "BACK TO TOP"]
            : seamTokens,
          time: t,
          seed,
          emberSpanRows: w < 900 ? 6 : 8,
          showAmber: true,
        })
      }
    }, 24)
  }, [to])
  return <canvas className={to === "orbit" ? "edge bottom" : to === "enter" ? "edge enter" : "edge"} ref={ref} aria-hidden="true" />
}

export function CodeField() {
  const field = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = field.current!
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const renderer = createCodeRenderer(ctx)
    const features = canvas.closest<HTMLElement>(".features")!
    const chapters = features.querySelector<HTMLElement>(".chapters")!
    const sections = Array.from(chapters.querySelectorAll("section"))
    const hint = canvas.parentElement!.querySelector<HTMLElement>(".hint")!
    const hud = canvas.parentElement!.querySelector<HTMLElement>(".chapter-hud")
    const hudIndex = hud?.querySelector<HTMLElement>(".hud-index")
    const hudName = hud?.querySelector<HTMLElement>(".hud-name")
    const hudPips = hud ? Array.from(hud.querySelectorAll<HTMLElement>(".hud-pips a")) : []
    const mobileStage = canvas.parentElement!.querySelector<HTMLElement>(".mobile-stage")
    const mobileCards = mobileStage ? Array.from(mobileStage.querySelectorAll<HTMLElement>(".mobile-card")) : []
    let pointer: { x: number; y: number } | null = null
    let lastActive = -1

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
      const target = goal
      const dt = time - previous
      previous = time
      if (reduced || dt > .25 || dt <= 0 || Math.abs(target - position) > 1.3) {
        position = target
        speed = 0
      } else {
        const delta = target - position
        const step = Math.sign(delta) * Math.abs(delta) * (1 - Math.exp(-dt * (compact ? 16 : 13)))
        position = Math.abs(delta) < .001 ? target : position + step
        speed += (step / dt - speed) * (1 - Math.exp(-dt * 12))
      }
      const title = goal
      const layout = [w, h, goal, title, reduced].join("/")
      if (layout !== lastLayout) {
        lastLayout = layout
        const active = Math.max(0, Math.min(homeLinks.length - 1, Math.round(inside)))
        const stageVisible = goal > -.48 && goal < sections.length - .42
        if (hud) {
          hud.style.setProperty("--hud-show", reduced ? "1" : stageVisible ? "1" : "0")
          hud.style.setProperty("--hud-progress", String(inside / Math.max(1, homeLinks.length - 1)))
        }
        if (mobileStage) {
          mobileStage.style.setProperty("--stage-show", reduced ? "1" : stageVisible ? "1" : "0")
          mobileStage.toggleAttribute("data-hidden", !reduced && !stageVisible)
        }
        if (active !== lastActive) {
          lastActive = active
          if (hudIndex) hudIndex.textContent = `0${active + 1}`
          if (hudName) hudName.textContent = homeLinks[active].name
          hudPips.forEach((pip, idx) => pip.toggleAttribute("data-active", idx === active))
          mobileCards.forEach((card, idx) => {
            const state = idx < active ? "past" : idx > active ? "future" : "active"
            card.dataset.state = state
            card.inert = state !== "active"
          })
        }
        if (!compact) {
          sections.forEach((section, i) => {
            const distance = title - i
            const enter = smooth((distance + .82) / .41)
            const leave = smooth((distance - .39) / .41)
            const drift = 28 * distance
            const offstage = enter < .1 || leave > .9
            section.toggleAttribute("data-offstage", !reduced && offstage)
            section.style.setProperty("--enter", String(reduced ? 1 : enter))
            section.style.setProperty("--leave", String(reduced ? 0 : leave))
            section.style.setProperty("--drift", (reduced ? 0 : Math.max(-100, Math.min(100, drift))) + "svh")
          })
        }
      }
      const local = !reduced && !compact && pointer ? { x: pointer.x - box.left, y: pointer.y - box.top } : null
      if (local) {
        hint.style.left = Math.min(w - 55, local.x + 20) + "px"
        hint.style.top = Math.min(h - 28, local.y + 20) + "px"
      }
      hint.hidden = compact || !local || local.y < 0 || local.y > h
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
      <div className="mobile-stage">
        {homeLinks.map((link, i) => (
          <div key={link.id} className="mobile-card" data-state={i === 0 ? "active" : "future"}>
            <a href={link.href} target={link.id === "email" ? undefined : "_blank"} rel="noopener noreferrer">
              <p className="caption"><i className="mobile-tick" aria-hidden="true" />00{i + 1} / {link.label} {link.isNew && <em>New</em>}</p>
              <strong className="mobile-heading">{link.name}</strong>
              <span className="go"><RollingText>{link.action}</RollingText> <b aria-hidden="true">↗</b></span>
            </a>
          </div>
        ))}
      </div>
      <div className="chapter-hud" aria-label="展示章節進度">
        <span className="hud-count"><b className="hud-index">01</b> / 0{homeLinks.length}</span>
        <span className="hud-pips">
          {homeLinks.map((link, i) => (
            <a key={link.id} href={`#${link.id}`} aria-label={`跳轉到 0${i + 1} ${link.name}`} data-active={i === 0 ? "" : undefined} />
          ))}
        </span>
        <span className="hud-name">{homeLinks[0].name}</span>
      </div>
    </div>
  )
}
