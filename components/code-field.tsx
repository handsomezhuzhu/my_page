"use client"

import { useEffect, useRef } from "react"
import { animate, atlas, clamp, noise, smooth } from "@/lib/ascii"
import { drawSymbol } from "@/lib/symbols"
import { homeLinks } from "@/lib/home-links"

const symbols = "01A72B/$%9<>;#*{3}4!+=_.X"
const words = homeLinks.map(link => link.name.toUpperCase() + "  /  " + link.href.replace(/^https?:\/\//, "").toUpperCase()).join("   ") + "   SIMON ZHU   CODE & WORDS   "

export function CodeEdge({ bottom = false }: { bottom?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    return animate(canvas, (w, h, t) => {
      ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
      ctx.clearRect(0, 0, w, h)
      ctx.font = "bold 11px Consolas, monospace"
      const tick = Math.floor(t * 6)
      const cell = h / 16
      for (let x = 0; x < w; x += 8) {
        const height = Math.sin(x / 55 + t) + .8 * Math.sin(x / 16 - t * .7)
        for (let row = -8; row < 8; row++) {
          const id = x * 37 + row + 8
          const level = row + height + (noise(id + tick) - .5) * 4
          const dark = level > 0
          const y = (8 + row) * cell
          if ((bottom && !dark) || (!bottom && (dark || row >= 0))) {
            ctx.fillStyle = bottom || dark ? "#191919" : "#f0ede6"
            ctx.fillRect(x, y, 8.5, cell + .6)
          }
          if (noise(id * 9) * 6 < Math.abs(level)) continue
          ctx.fillStyle = bottom || dark ? "#f0ede6" : "#191919"
          ctx.globalAlpha = clamp((6 - Math.abs(level)) / 5)
          ctx.fillText(words[(id + tick) % words.length], x, y + cell * .78)
          ctx.globalAlpha = 1
        }
      }
    }, 12)
  }, [bottom])
  return <canvas className={bottom ? "edge bottom" : "edge"} ref={ref} aria-hidden="true" />
}

export function CodeField() {
  const field = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = field.current!
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const mask = document.createElement("canvas")
    const pen = mask.getContext("2d", { willReadFrequently: true })!
    const glyphs = atlas(20)
    const firstSection = canvas.closest(".features")!.querySelector("section")!
    const hint = canvas.parentElement!.querySelector<HTMLElement>(".hint")!
    let mx = -1000, my = -1000, pulse = -10
    function move(e: PointerEvent) {
      const box = canvas.getBoundingClientRect()
      mx = e.clientX - box.left
      my = e.clientY - box.top
      hint.style.left = Math.min(box.width - 55, mx + 18) + "px"
      hint.style.top = Math.min(box.height - 28, my + 18) + "px"
      hint.hidden = e.pointerType !== "mouse"
    }
    function leave() {
      mx = my = -1000
      hint.hidden = true
    }
    function click(e: PointerEvent) {
      move(e)
      pulse = performance.now() / 1000
    }
    canvas.addEventListener("pointermove", move)
    canvas.addEventListener("pointerleave", leave)
    canvas.addEventListener("pointerdown", click)
    const stop = animate(canvas, (w, h, time, reduced) => {
      const compact = w <= 480 || (w < 900 && h >= 650)
      const dx = compact ? 6 : Math.max(7.5, w / 216)
      const dy = dx * 1.83
      const cols = Math.ceil(w / dx), rows = Math.ceil(h / dy)
      const size = Math.min(w * (compact ? .95 : .47), h * (compact ? .49 : .85))
      const cx = w * (compact ? .5 : .735), cy = h * (compact ? .67 : .51)
      const box = canvas.getBoundingClientRect()
      const first = firstSection.getBoundingClientRect()
      const position = (h / 2 + box.top - first.top) / first.height - .5
      const index = Math.max(0, Math.min(homeLinks.length - 1, Math.round(position)))
      const fade = 1 - smooth((Math.abs(position - index) - .22) / .29)
      if (mask.width !== cols || mask.height !== rows) {
        mask.width = cols
        mask.height = rows
      }
      pen.resetTransform()
      pen.clearRect(0, 0, cols, rows)
      pen.setTransform(size / (100 * dx), 0, 0, size / (100 * dy), (cx - size / 2) / dx, (cy - size / 2) / dy)
      drawSymbol(pen, homeLinks[index].shape, time)
      const pixels = pen.getImageData(0, 0, cols, rows).data
      ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
      ctx.clearRect(0, 0, w, h)
      const stamp = Math.floor(time * 8)
      for (let row = 0; row < rows; row++) {
        const y = row * dy
        const start = Math.floor(noise(row * 71) * words.length)
        const flow = Math.sin(row * .15 + time * .6)
        for (let col = 0; col < cols; col++) {
          const x = col * dx, id = row * cols + col
          const rand = noise(id)
          const shimmer = noise(id + stamp * 373)
          const k = 4 * id
          const ink = pixels[k] * pixels[k + 3] / 65025
          const dist = Math.hypot(x - mx, y - my)
          const wave = reduced ? 0 : clamp(1 - Math.abs(dist - (time - pulse) * 590) / 68)
          const focus = reduced ? 0 : clamp(1 - dist / 145)
          const haze = smooth((compact ? y / h : x / w) * 1.9 - .45)
          const mist = .5 + .5 * Math.sin(col * .048 + flow * 1.9 + time * .65 + row * .075)
          const glow = fade * ink * (.72 + .44 * shimmer)
          const grain = haze * mist ** 3 * rand ** 4 * (.28 + .32 * shimmer)
          const alpha = (.035 + glow + grain) * (1 - focus) + wave * .92 + focus * shimmer * .6
          ctx.globalAlpha = clamp(alpha)
          const char = grain + glow + wave + focus > .14 && shimmer > .42
            ? symbols[Math.floor(shimmer * symbols.length)]
            : words[(start + col) % words.length]
          if (char !== " ") ctx.drawImage(glyphs, (char.charCodeAt(0) - 32) * 20, 0, 20, 20, x - dx * .3, y, dx * 1.56, dx * 1.56)
        }
      }
      ctx.globalAlpha = 1
    }, 24)
    return () => {
      stop()
      canvas.removeEventListener("pointermove", move)
      canvas.removeEventListener("pointerleave", leave)
      canvas.removeEventListener("pointerdown", click)
    }
  }, [])
  return (
    <div className="field">
      <canvas ref={field} aria-hidden="true" />
      <span className="hint" aria-hidden="true" hidden>CLICK</span>
    </div>
  )
}
