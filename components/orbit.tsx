"use client"

import { useEffect, useRef } from "react"
import { animate, clamp, smooth } from "@/lib/ascii"
import { createOrbit } from "@/lib/orbit"
import { homeLinks } from "@/lib/home-links"

export function Orbit({ footer = false }: { footer?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const paint = createOrbit(ctx, footer)
    const stage = canvas.parentElement!
    const hint = stage.querySelector<HTMLElement>(".hint")!
    const summary = stage.querySelector<HTMLElement>(".summary")
    const receipt = summary?.querySelector<HTMLElement>(".receipt")
    const counter = summary?.querySelector<HTMLElement>(".digits > span")
    const rows = summary?.querySelectorAll("li")
    const copy = stage.querySelector<HTMLElement>(".hero-copy")
    const track = stage.parentElement!
    const start = performance.now() / 1000
    let down = 0, released = -10, strength = 0
    let previousLayout = ""
    let pointerX = Infinity, pointerY = Infinity
    let lastTime = -1, travel = 0, speed = 0
    function move(e: PointerEvent) {
      const box = canvas.getBoundingClientRect()
      pointerX = e.clientX - box.left
      pointerY = e.clientY - box.top
      hint.style.left = Math.min(box.width - 115, pointerX + 18) + "px"
      hint.style.top = Math.min(box.height - 28, pointerY + 18) + "px"
    }
    function press(e: PointerEvent) {
      if (e.button !== 0 || !e.isPrimary) return
      move(e)
      canvas.setPointerCapture(e.pointerId)
      down = performance.now() / 1000
    }
    function release(e: PointerEvent) {
      if (!down) return
      released = performance.now() / 1000
      strength = smooth((released - down) / 1.2)
      down = 0
      if (e.pointerType !== "mouse" || !canvas.matches(":hover")) leave()
    }
    function leave() {
      if (!down) pointerX = pointerY = Infinity
    }
    canvas.addEventListener("pointermove", move)
    canvas.addEventListener("pointerdown", press)
    canvas.addEventListener("lostpointercapture", release)
    canvas.addEventListener("pointerleave", leave)

    const stop = animate(canvas, (w, h, time, reduced) => {
      const pinned = !footer && getComputedStyle(stage).position === "sticky"
      const mobile = w < 900
      // Distances are in viewport heights. Ease the visual camera, leaving
      // native scrolling, keyboard navigation and touch momentum untouched.
      const target = pinned ? -track.getBoundingClientRect().top / h : 0
      const dt = time - lastTime
      lastTime = time
      if (!pinned || dt <= 0 || dt > .35 || target > 2.6) {
        travel = Math.min(2.6, target)
        speed = 0
      } else {
        const delta = target - travel
        const step = Math.sign(delta) * Math.min(Math.abs(delta) * (1 - Math.exp(-dt * 8)), dt * 4.4)
        travel = Math.abs(delta) < .001 ? target : travel + step
        speed += (step / dt - speed) * (1 - Math.exp(-dt * 12))
      }

      // 0.04–0.60: cover the copy. 0.82–1.90: travel through the centre.
      // The last 0.7 viewport feeds the directory through the scanner.
      const take = smooth((travel - .04) / .56)
      const iris = clamp((travel - .82) / 1.08) ** 1.5
      const roll = pinned ? clamp((travel - 1.9) / .69) : 1
      const left = footer || mobile ? 0 : (w / 2 + 8) * (1 - take)
      const top = mobile && copy && (pinned || getComputedStyle(canvas).position === "absolute")
        ? copy.offsetHeight * (1 - take) : 0
      const aperture = iris * (Math.hypot(w, h) * .5 + 2)
      const layout = [w, h, pinned, travel, top].join("/")
      if (layout !== previousLayout && copy && summary && receipt && counter) {
        previousLayout = layout
        canvas.style.clipPath = `inset(${top}px 0 0 ${left}px)`
        copy.style.setProperty("--take", String(take))
        copy.style.transform = `translate${mobile ? "Y" : "X"}(${-96 * take}px)`
        copy.inert = take > .68
        summary.inert = pinned && iris < .85
        summary.style.clipPath = pinned && iris < 1 ? `circle(${aperture}px at center)` : "none"
        summary.style.visibility = pinned && iris === 0 ? "hidden" : "visible"
        summary.style.setProperty("--scale", String(pinned ? .52 + .48 * Math.sqrt(iris) : 1))
        summary.style.setProperty("--reveal", String(pinned ? smooth((travel - 1.09) / .72) : 1))
        receipt.style.setProperty("--lift", (1 - roll) * (mobile ? 7 : 55) + "svh")
        const value = roll * homeLinks.length
        const digit = Math.floor(value)
        const advance = smooth((value - digit - .22) / .56)
        counter.style.transform = `translateY(-${digit + advance}em)`
        rows?.forEach((row, i) => {
          row.toggleAttribute("data-lit", roll > 0 && roll < 1 && i === Math.floor(roll * rows.length))
          const appear = pinned ? smooth((travel - 1.36 - i * .115) / .38) : 1
          row.style.setProperty("--row", String(appear))
        })
        receipt.style.setProperty("--roll", String(roll))
      }
      const charge = down ? clamp((time - down) / 1.2) : 0
      const label = down ? charge === 1 ? "RELEASE" : "KEEP HOLDING" : "CLICK & HOLD"
      if (hint.textContent !== label) hint.textContent = label
      const hidden = reduced || !Number.isFinite(pointerX) || iris > 0
      if (hint.hidden !== hidden) hint.hidden = hidden
      if (iris === 1) return

      paint({
        width: w, height: h, left, top, time, travel, take, speed, aperture,
        intro: reduced || footer ? 1 : clamp((time - start - .16) / 2.04 + travel * 2),
        charge: smooth(charge), releaseAge: Math.max(0, time - released),
        strength: reduced ? 0 : strength, pointerX, pointerY,
      })
    }, footer ? 30 : 60)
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
