"use client"

import { useEffect, useRef } from "react"
import { animate, atlas, clamp, smooth } from "@/lib/ascii"
import { createOrbit } from "@/lib/orbit"
import { paintCurtain } from "@/lib/curtain"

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
    const curtain = footer ? null : stage.querySelector<HTMLCanvasElement>(".curtain")
    const curtainCtx = curtain?.getContext("2d") ?? null
    const contact = stage.querySelector<HTMLElement>(".signoff")
    const copy = stage.querySelector<HTMLElement>(".hero-copy")
    const track = stage.parentElement!
    const start = performance.now() / 1000
    let down = 0, released = -10, strength = 0
    let previousLayout = ""
    let pointerX = Infinity, pointerY = Infinity
    let lastTime = -1, travel = 0, speed = 0

    // When the stage unpins (short viewports or reduced motion), reset inline styles
    // so the poem sits cleanly in normal document flow.
    function resetStage() {
      if (!copy || !verse || getComputedStyle(stage).position === "sticky") return
      previousLayout = ""
      lastTime = -1
      canvas.style.clipPath = ""
      canvas.removeAttribute("data-verse")
      stage.removeAttribute("data-handoff")
      copy.inert = verse.inert = false
      copy.style.removeProperty("--take")
      copy.style.transform = ""
      verse.style.clipPath = ""
      verse.style.visibility = ""
      verse.dataset.active = "static"
      verse.style.removeProperty("--scale")
      verse.style.removeProperty("--depart")
      if (curtain) curtain.hidden = true
    }
    const layoutObserver = new ResizeObserver(resetStage)
    if (verse) layoutObserver.observe(stage)

    function move(e: PointerEvent) {
      if (e.pointerType === "touch") return
      const box = canvas.getBoundingClientRect()
      pointerX = e.clientX - box.left
      pointerY = e.clientY - box.top
      hint.style.left = Math.min(box.width - 115, pointerX + 18) + "px"
      hint.style.top = Math.min(box.height - 28, pointerY + 18) + "px"
    }
    function press(e: PointerEvent) {
      if (e.pointerType === "touch" || e.button !== 0 || !e.isPrimary) return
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
      // Distances are in viewport heights. Ease the visual camera while keeping
      // native scrolling, anchor jumps, keyboard navigation and touch momentum crisp.
      const target = pinned ? Math.max(0, -track.getBoundingClientRect().top / h) : 0
      const limit = Math.max(0, (track.offsetHeight - h) / h)
      const exit = clamp(target - limit)
      const dt = time - lastTime
      lastTime = time
      if (!pinned || dt <= 0 || dt > .35 || target > limit + .18 || Math.abs(target - travel) > 1.15) {
        travel = Math.min(limit, target)
        speed = 0
      } else {
        const delta = target - travel
        const step = Math.sign(delta) * Math.min(Math.abs(delta) * (1 - Math.exp(-dt * 9.5)), dt * 4.8)
        travel = Math.abs(delta) < .001 ? target : travel + step
        speed += (step / dt - speed) * (1 - Math.exp(-dt * 12))
      }

      // Normalize progress against the actual pinned scroll distance (`limit`)
      // so mobile can use snappier track heights without shifting any choreography beat.
      const u = pinned && limit > 0 ? clamp(travel / limit) : 0
      const visualTravel = u * 3.15
      const trackTop = track.getBoundingClientRect().top
      const approach = footer && pinned ? clamp(1 - trackTop / h) : 1
      const take = footer ? 0 : smooth((u - .013) / .171)
      const open = footer ? (pinned ? smooth(u / .82) : 1) : 0
      const iris = footer ? open : clamp((u - .248) / .298) ** 1.45
      const bridge = footer || !pinned ? 0 : clamp((u - .673) / .305)
      const handedOff = !footer && pinned && bridge >= .5
      const left = footer || mobile ? 0 : (w / 2 + 8) * (1 - take)
      const top = mobile && copy && (pinned || getComputedStyle(canvas).position === "absolute")
        ? copy.offsetHeight * (1 - take) : 0
      const contactRadius = contact ? contact.offsetWidth * .5 : 0
      const aperture = contact
        ? (pinned ? 7 + open * Math.max(0, contactRadius - 7) : contactRadius)
        : iris * (Math.hypot(w, h) * .5 + 2)
      const layout = [w, h, pinned, travel, top, exit, Math.round(approach * 200)].join("/")

      if (layout !== previousLayout && pinned && copy && verse) {
        previousLayout = layout
        canvas.style.clipPath = `inset(${top}px 0 0 ${left}px)`
        canvas.toggleAttribute("data-verse", iris > 0)
        stage.toggleAttribute("data-handoff", handedOff)
        copy.style.setProperty("--take", String(take))
        copy.style.transform = `translate${mobile ? "Y" : "X"}(${(mobile ? -56 : -96) * take}px)`
        copy.inert = take > .68 || handedOff
        verse.inert = iris < .7 || bridge > .12
        verse.style.clipPath = iris < 1 ? `circle(${aperture}px at center)` : "none"
        verse.style.visibility = iris === 0 || handedOff ? "hidden" : "visible"
        if (iris >= .35 && !handedOff) verse.dataset.active = "true"
        else if (iris < .08) delete verse.dataset.active
        // Scale gently into focus as the circular iris opens, with zero internal
        // horizontal slicing of the Chinese glyphs.
        verse.style.setProperty("--scale", String(.78 + .22 * Math.sqrt(iris)))
        verse.style.setProperty("--depart", String(smooth(bridge / .44)))
      } else if (layout !== previousLayout && contact) {
        previousLayout = layout
        const ratio = contactRadius > 0 ? aperture / contactRadius : 1
        const copyAlpha = pinned ? smooth((open - .30) / .42) : 1
        // Lock text zoom strictly inside the expanding circular aperture so the
        // email scales dramatically forward (~0.35x -> 1.0x) without ever touching
        // or clipping against the circular rim.
        const copyScale = pinned ? Math.min(1, ratio * .92 + open ** 3 * .08) : 1
        contact.style.setProperty("--open", String(open))
        contact.style.setProperty("--aperture", `${aperture.toFixed(1)}px`)
        contact.style.setProperty("--copy-alpha", String(copyAlpha))
        contact.style.setProperty("--copy-scale", String(copyScale))
        contact.toggleAttribute("data-offstage", pinned && open < .48)
      }

      const charge = !footer && down ? clamp((time - down) / 1.2) : 0
      const label = down ? charge === 1 ? "RELEASE" : "KEEP HOLDING" : "CLICK & HOLD"
      if (hint.textContent !== label) hint.textContent = label
      const hidden = footer || mobile || reduced || !Number.isFinite(pointerX) || iris > 0
      if (hint.hidden !== hidden) hint.hidden = hidden

      if (handedOff) {
        // Clear the orbital/paper backdrop completely once hidden behind the solid
        // ASCII curtain so the pinned Links directory underneath shows through cleanly.
        ctx.resetTransform()
        ctx.clearRect(0, 0, canvas.width, canvas.height)
      } else {
        if (footer || iris < 1) paint({
          width: w, height: h, left, top, shift: 0, time,
          travel: footer ? .18 + approach * .14 + open * .84 : visualTravel,
          take: footer ? approach * .12 + open * .55 : take,
          speed: footer ? speed * .55 : speed,
          aperture,
          intro: reduced || footer ? 1 : clamp((time - start - .16) / 2.04 + visualTravel * 2),
          charge: smooth(charge), releaseAge: Math.max(0, time - released),
          strength: footer || reduced ? 0 : strength,
          pointerX: footer || mobile ? Infinity : pointerX,
          pointerY: footer || mobile ? Infinity : pointerY,
        })
        if (!footer && iris > 0) {
          ctx.save()
          ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
          if (iris < 1) {
            ctx.beginPath()
            ctx.arc(w / 2, h / 2, aperture, 0, Math.PI * 2)
            ctx.clip()
          }
          ctx.fillStyle = "#f0ede6"
          ctx.fillRect(0, 0, w, h)
          ctx.restore()
        }
      }

      // Paint the Motto -> Links stepped ASCII ink curtain cleanly above the verse.
      if (curtain && curtainCtx) {
        const active = !reduced && bridge > .001 && bridge < .999
        if (curtain.hidden !== !active) curtain.hidden = !active
        if (active) {
          if (curtain.width !== canvas.width || curtain.height !== canvas.height) {
            curtain.width = canvas.width
            curtain.height = canvas.height
          }
          paintCurtain(curtainCtx, w, h, time, bridge)
        }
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
