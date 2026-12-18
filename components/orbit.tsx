"use client"

import { useEffect, useRef } from "react"
import { animate, atlas, clamp, smooth } from "@/lib/ascii"
import { createOrbit } from "@/lib/orbit"
import { createRiver } from "@/lib/river"

export function Orbit({ footer = false }: { footer?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const glyphs = atlas(32, undefined, !footer)
    const paint = createOrbit(ctx, footer, glyphs)
    const stage = canvas.parentElement!
    const hint = stage.querySelector<HTMLElement>(".hint")!
    const verse = stage.querySelector<HTMLElement>(".verse")
    const river = footer ? null : createRiver(ctx, glyphs)
    const contact = stage.querySelector<HTMLElement>(".signoff")
    const copy = stage.querySelector<HTMLElement>(".hero-copy")
    const track = stage.parentElement!
    const start = performance.now() / 1000
    let down = 0, released = -10, strength = 0
    let previousLayout = ""
    let pointerX = Infinity, pointerY = Infinity
    let lastTime = -1, travel = 0, speed = 0
    // When the stage unpins, the quote is a full screen below the canvas.
    // It may come back into view before the canvas gets another frame.
    function resetStage() {
      if (!copy || !verse || getComputedStyle(stage).position === "sticky") return
      previousLayout = ""
      lastTime = -1
      canvas.style.clipPath = ""
      canvas.removeAttribute("data-verse")
      copy.inert = verse.inert = false
      copy.style.removeProperty("--take")
      copy.style.transform = ""
      verse.style.clipPath = ""
      verse.style.visibility = ""
      verse.style.removeProperty("--scale")
      verse.style.removeProperty("--reveal")
      verse.style.removeProperty("--exit")
    }
    const layoutObserver = new ResizeObserver(resetStage)
    if (verse) layoutObserver.observe(stage)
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
    function focus() {
      if (document.activeElement?.matches(":focus-visible")) {
        track.scrollIntoView({ block: "end", behavior: "instant" })
      }
    }
    contact?.addEventListener("focusin", focus)
    canvas.addEventListener("pointermove", move)
    canvas.addEventListener("pointerdown", press)
    canvas.addEventListener("lostpointercapture", release)
    canvas.addEventListener("pointerleave", leave)

    const stop = animate(canvas, (w, h, time, reduced) => {
      const pinned = getComputedStyle(stage).position === "sticky"
      const mobile = w < 900
      // Distances are in viewport heights. Ease the visual camera, leaving
      // native scrolling, keyboard navigation and touch momentum untouched.
      const target = pinned ? Math.max(0, -track.getBoundingClientRect().top / h) : 0
      const limit = Math.max(0, (track.offsetHeight - h) / h)
      const exit = clamp(target - limit)
      const dt = time - lastTime
      lastTime = time
      if (!pinned || dt <= 0 || dt > .35 || target > limit + .1) {
        travel = Math.min(limit, target)
        speed = 0
      } else {
        const delta = target - travel
        const step = Math.sign(delta) * Math.min(Math.abs(delta) * (1 - Math.exp(-dt * 8)), dt * 4.4)
        travel = Math.abs(delta) < .001 ? target : travel + step
        speed += (step / dt - speed) * (1 - Math.exp(-dt * 12))
      }

      // The first ring expands through a whole page. The closing one
      // opens in place around the contact details.
      const take = footer ? 0 : smooth((travel - .04) / .56)
      const iris = footer ? (pinned ? smooth((travel + .09) / .8) : 1)
        : clamp((travel - .82) / 1.08) ** 1.5
      const left = footer || mobile ? 0 : (w / 2 + 8) * (1 - take)
      const top = mobile && copy && (pinned || getComputedStyle(canvas).position === "absolute")
        ? copy.offsetHeight * (1 - take) : 0
      const shift = contact
        ? Math.min((pinned ? exit * .72 : .1) * h, h * .42 - contact.offsetWidth * .5) : 0
      const aperture = iris * (contact ? contact.offsetWidth * .5 : Math.hypot(w, h) * .5 + 2)
      const layout = [w, h, pinned, travel, top, exit].join("/")
      if (layout !== previousLayout && pinned && copy && verse) {
        previousLayout = layout
        canvas.style.clipPath = `inset(${top}px 0 0 ${left}px)`
        canvas.toggleAttribute("data-verse", iris > 0)
        copy.style.setProperty("--take", String(take))
        copy.style.transform = `translate${mobile ? "Y" : "X"}(${-96 * take}px)`
        copy.inert = take > .68
        verse.inert = iris < .7
        verse.style.clipPath = iris < 1 ? `circle(${aperture}px at center)` : "none"
        verse.style.visibility = iris === 0 ? "hidden" : "visible"
        verse.style.setProperty("--scale", String(.58 + .42 * Math.sqrt(iris)))
        verse.style.setProperty("--reveal", String(smooth((travel - 1.04) / .74)))
        verse.style.setProperty("--exit", String(smooth(exit * 1.65)))
      } else if (layout !== previousLayout && contact) {
        previousLayout = layout
        contact.style.setProperty("--open", String(iris))
        contact.style.setProperty("--shift", shift + "px")
        contact.toggleAttribute("data-offstage", iris < .65)
      }
      const charge = down ? clamp((time - down) / 1.2) : 0
      const label = down ? charge === 1 ? "RELEASE" : "KEEP HOLDING" : "CLICK & HOLD"
      if (hint.textContent !== label) hint.textContent = label
      const hidden = reduced || !Number.isFinite(pointerX) || (!footer && iris > 0)
      if (hint.hidden !== hidden) hint.hidden = hidden
      if (footer || iris < 1) paint({
        width: w, height: h, left, top, shift, time, travel: footer ? iris * .52 : travel, take, speed, aperture,
        intro: reduced || footer ? 1 : clamp((time - start - .16) / 2.04 + travel * 2),
        charge: smooth(charge), releaseAge: Math.max(0, time - released),
        strength: reduced ? 0 : strength, pointerX, pointerY,
      })
      if (river && iris > 0) {
        ctx.save()
        ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
        if (iris < 1) {
          ctx.beginPath()
          ctx.arc(w / 2, h / 2, aperture, 0, Math.PI * 2)
          ctx.clip()
        }
        ctx.fillStyle = "#f0ede6"
        ctx.fillRect(0, 0, w, h)
        river(w, h, time, iris, exit, pointerX, pointerY)
        ctx.restore()
      }
    }, footer ? 30 : 60)
    return () => {
      stop()
      layoutObserver.disconnect()
      contact?.removeEventListener("focusin", focus)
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
