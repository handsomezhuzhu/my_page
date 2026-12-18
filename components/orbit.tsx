"use client"

import { useEffect, useRef } from "react"
import { animate, atlas, clamp, noise, smooth } from "@/lib/ascii"
import { homeLinks } from "@/lib/home-links"

const phrase = "SIMON ZHU / CODE & WORDS <SIMON.ZHU /> "
const tau = Math.PI * 2

export function Orbit({ footer = false }: { footer?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const stage = canvas.parentElement!
    const hint = stage.querySelector<HTMLElement>(".hint")!
    const summary = stage.querySelector<HTMLElement>(".summary")
    const receipt = summary?.querySelector<HTMLElement>(".receipt")
    const counter = summary?.querySelector<HTMLElement>(".counter span")
    const rows = summary?.querySelectorAll("li")
    const copy = stage.querySelector<HTMLElement>(".hero-copy")
    const track = stage.parentElement!
    const glyphs = atlas(28)
    const start = performance.now() / 1000
    let down = 0, released = -10, strength = 0
    let previousLayout = ""
    let pointer = false
    function move(e: PointerEvent) {
      pointer = true
      const box = canvas.getBoundingClientRect()
      hint.style.left = Math.min(box.width - 115, e.clientX - box.left + 18) + "px"
      hint.style.top = Math.min(box.height - 28, e.clientY - box.top + 18) + "px"
    }
    function press(e: PointerEvent) {
      if (e.button !== 0) return
      move(e)
      canvas.setPointerCapture(e.pointerId)
      down = performance.now() / 1000
    }
    function release(e: PointerEvent) {
      if (!down) return
      released = performance.now() / 1000
      strength = clamp((released - down) / 1.2)
      down = 0
      pointer = e.pointerType === "mouse" && canvas.matches(":hover")
    }
    function leave() { if (!down) pointer = false }
    canvas.addEventListener("pointermove", move)
    canvas.addEventListener("pointerdown", press)
    canvas.addEventListener("lostpointercapture", release)
    canvas.addEventListener("pointerleave", leave)

    const stop = animate(canvas, (w, h, time, reduced) => {
      const pinned = !footer && getComputedStyle(stage).position === "sticky"
      const mobile = w < 900
      const scroll = pinned ? clamp(-track.getBoundingClientRect().top / (track.offsetHeight - h)) : 0
      // First move the seam to the edge, then travel through the opening.
      const take = smooth(scroll / .24)
      const zoom = smooth((scroll - .21) / .46)
      const iris = Math.pow(clamp((scroll - .32) / .35), 2.5)
      const roll = pinned ? clamp((scroll - .67) / .325) : 1
      const x = footer || mobile ? 0 : (w / 2 + 8) * (1 - take)
      const y = mobile && copy && (pinned || getComputedStyle(canvas).position === "absolute")
        ? copy.offsetHeight * (1 - take) : 0
      const cx = (w + x) / 2, cy = (h + y) / 2
      const radius = Math.hypot(w - cx, h - cy)
      const layout = [w, h, pinned, scroll, y].join("/")
      if (layout !== previousLayout && copy && summary && receipt && counter) {
        previousLayout = layout
        canvas.style.clipPath = `inset(${y}px 0 0 ${x}px)`
        copy.style.opacity = String(clamp(1 - take * 1.6))
        copy.style.transform = `translate${mobile ? "Y" : "X"}(${-96 * take}px)`
        copy.inert = take > .6
        summary.inert = pinned && iris < .85
        summary.style.clipPath = pinned ? `circle(${iris * (radius + 2)}px at center)` : "none"
        summary.style.visibility = pinned && iris === 0 ? "hidden" : "visible"
        summary.style.setProperty("--scale", String(pinned ? .68 + .32 * Math.sqrt(iris) : 1))
        receipt.style.setProperty("--lift", (1 - roll) * (mobile ? 24 : 58) + "svh")
        const count = Math.round(roll * homeLinks.length)
        const digits = String(count).padStart(2, "0")
        if (counter.textContent !== digits) counter.textContent = digits
        rows?.forEach((row, i) => row.toggleAttribute("data-lit", roll > 0 && roll < 1 && i === Math.floor(roll * rows.length)))
        receipt.style.setProperty("--roll", String(roll))
      }
      const charge = down ? clamp((time - down) / 1.2) : 0
      const burst = reduced ? 0 : strength * Math.exp(-4 * (time - released))
      const label = down ? charge === 1 ? "RELEASE" : "KEEP HOLDING" : "CLICK & HOLD"
      if (hint.textContent !== label) hint.textContent = label
      const hidden = reduced || !pointer || iris > 0
      if (hint.hidden !== hidden) hint.hidden = hidden
      if (iris === 1) return

      const dpr = canvas.width / w
      ctx.resetTransform()
      ctx.fillStyle = "#232323"
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.imageSmoothingEnabled = false
      const base = (mobile ? 17 : 21.5) * (footer ? 1.38 : 1)
      const spacing = base * (1 + .38 * take + 3.9 * zoom + .44 * burst)
      const intro = reduced || footer ? 1 : clamp((time - start) / 1.5)
      const rings = Math.ceil(radius / spacing) + 1
      ctx.fillStyle = "white"
      for (let i = 1; i <= rings; i++) {
        const seed = noise(i * 741)
        const edge = smooth((intro * 1.3 - i / rings) / .28)
        if (edge <= 0) continue
        const r = (i + .24 + .55 * charge * Math.sin(i * .68 - time * 5)) * spacing
        if (r < radius * iris - spacing) continue
        const depth = clamp(i / 22)
        const size = spacing * (.55 + .32 * depth)
        const n = Math.ceil(tau * r / (size * .63))
        const spin = time * (.045 + seed * .085) * (i % 3 ? 1 : -1)
        const angle = seed * tau + spin + .52 * take + zoom + (charge * 1.6 + burst * 1.6) * (1 - depth * .72)
        const offset = Math.floor(seed * phrase.length)
        for (let j = 0; j < n; j++) {
          const a = angle - j * tau / n
          const c = Math.cos(a), s = Math.sin(a)
          const px = cx + r * c, py = cy + r * s
          if (px < x - size || px > w + size || py < y - size || py > h + size) continue
          // Independent arcs break up the text while the dotted tracks stay intact.
          const wave = .46 * c + .32 * Math.sin(a * 2 + time * .26 + i * .43)
            + .34 * Math.sin(a * 3 - time * .37 + seed * 19) + seed * .62 - .395 + depth * .33
          const light = smooth((wave + .13 - .27 * noise(j * 17 + i * 143)) * 5)
          const char = phrase[(j + offset) % phrase.length]
          if (light < .05 || char === " ") {
            ctx.globalAlpha = edge * .31
            ctx.fillRect((px * dpr) | 0, (py * dpr) | 0, Math.max(1, size * dpr * .065), Math.max(1, size * dpr * .065))
          } else {
            ctx.globalAlpha = edge * light * (.72 + .28 * depth)
            ctx.setTransform(s * dpr, -c * dpr, c * dpr, s * dpr, px * dpr, py * dpr)
            ctx.drawImage(glyphs, (char.charCodeAt(0) - 32) * 28, 0, 28, 28, -size / 2, -size / 2, size, size)
            ctx.resetTransform()
          }
        }
      }
      ctx.globalAlpha = 1
    }, 45)
    return () => {
      stop()
      canvas.removeEventListener("pointermove", move)
      canvas.removeEventListener("pointerdown", press)
      canvas.removeEventListener("lostpointercapture", release)
      canvas.removeEventListener("pointerleave", leave)
    }
  }, [footer])

  return (
    <>
      <canvas ref={ref} className="orbit" aria-hidden="true" />
      <span hidden className="hint" aria-hidden="true" />
    </>
  )
}
