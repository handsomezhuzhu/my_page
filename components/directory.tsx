"use client"

import { useEffect, useRef } from "react"
import { clamp, smooth } from "@/lib/ascii"
import { homeLinks } from "@/lib/home-links"

const DIGIT_SLOT_EM = 1.28

export function Directory() {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const track = ref.current!
    const panel = track.querySelector<HTMLElement>(".summary")!
    const counter = panel.querySelector<HTMLElement>(".digits > span")!
    const stage = panel.querySelector<HTMLElement>(".receipt-stage")!
    const ticket = stage.querySelector<HTMLElement>(".receipt")!
    const header = ticket.querySelector<HTMLElement>(".receipt-title")!
    const rows = ticket.querySelectorAll("li")
    const media = matchMedia("(prefers-reduced-motion: reduce)")
    let prevKey = ""

    function update() {
      const height = panel.offsetHeight || 1
      const pinned = getComputedStyle(panel).position === "sticky"
      const compact = window.innerWidth < 900
      const offset = -track.getBoundingClientRect().top
      const p = offset / height

      // Synced to the Motto -> Links ASCII curtain lifting off, then mechanical
      // receipt feed, then graceful departure into Features (tighter track on mobile).
      const arrive = pinned
        ? (compact ? smooth((p - .06) / .32) : smooth((p - .09) / .44))
        : 1
      const roll = pinned
        ? (compact ? clamp((p - .38) / .64) : clamp((p - .53) / 1.12))
        : 1
      const depart = pinned
        ? (compact ? smooth((p - 1.16) / .56) : smooth((p - 1.95) / .70))
        : 0

      const ticketHeight = ticket.offsetHeight || 1
      const stops = [
        clamp((header.offsetTop + header.offsetHeight + 6) / ticketHeight),
        ...Array.from(rows, row => clamp((row.offsetTop + row.offsetHeight + 4) / ticketHeight)),
      ]
      const value = roll * rows.length
      const seg = Math.min(rows.length - 1, Math.floor(value))
      const segFrac = clamp(value - seg)
      const feed = pinned
        ? (roll >= .999 ? 1 : stops[seg] + (stops[seg + 1] - stops[seg]) * segFrac)
        : 1

      const key = `${arrive.toFixed(4)}/${roll.toFixed(4)}/${depart.toFixed(4)}/${feed.toFixed(4)}/${pinned}`
      if (key === prevKey) return
      prevKey = key

      // Advance the odometer smoothly across [0.22, 0.72] of each row's feed so
      // the left counter and the active inverted row flip in exact 1:1 lockstep.
      const whole = Math.min(rows.length, Math.floor(value))
      const frac = value - whole
      const advance = whole < rows.length ? smooth((frac - .22) / .50) : 0
      counter.style.transform = `translateY(-${(whole + advance) * DIGIT_SLOT_EM}em)`

      const printing = pinned && roll > .015 && roll < .992
      const displayed = Math.floor(value + .52)
      const activeIndex = printing && displayed >= 1 ? Math.min(rows.length - 1, displayed - 1) : -1
      // Reciprocating carriage sweep across the thermal print-head bar.
      const carriage = .5 - .5 * Math.cos(value * Math.PI * 2)

      panel.style.setProperty("--arrive", String(arrive))
      panel.style.setProperty("--roll", String(roll))
      panel.style.setProperty("--feed", String(feed))
      panel.style.setProperty("--depart", String(depart))
      panel.style.setProperty("--carriage", String(carriage))
      stage.toggleAttribute("data-printing", printing)

      rows.forEach((row, i) => {
        row.toggleAttribute("data-lit", i === activeIndex)
        row.toggleAttribute("data-offstage", pinned && (value < i + .35 || arrive < .3))
      })
    }

    // A keyboard user can tab ahead of the scroll-driven print feed.
    function focus() {
      if (!document.activeElement?.matches(":focus-visible")) return
      if (getComputedStyle(panel).position !== "sticky") return
      if (track.getBoundingClientRect().top > -panel.offsetHeight * (window.innerWidth < 900 ? 1.0 : 1.6)) {
        track.querySelector("#links")!.scrollIntoView({ behavior: "instant" })
        update()
      }
    }

    update()
    const resize = new ResizeObserver(update)
    resize.observe(track)
    resize.observe(ticket)
    window.addEventListener("scroll", update, { passive: true })
    ticket.addEventListener("focusin", focus)
    media.addEventListener("change", update)
    return () => {
      resize.disconnect()
      window.removeEventListener("scroll", update)
      ticket.removeEventListener("focusin", focus)
      media.removeEventListener("change", update)
    }
  }, [])

  return (
    <section className="directory" ref={ref} aria-labelledby="links-title">
      <div className="marker" id="links" tabIndex={-1} />
      <div className="summary">
        <div className="directory-title">
          <h2 id="links-title">Links <small className="caption">連結</small></h2>
          <div className="counter" aria-hidden="true">
            <span>~0</span>
            <span className="digits">
              <span style={{ transform: `translateY(-${homeLinks.length * DIGIT_SLOT_EM}em)` }}>
                {Array.from({ length: homeLinks.length + 1 }, (_, n) => <span key={n}>{n}</span>)}
              </span>
            </span>
          </div>
          <p className="caption">Code &amp; Words <small>Est. 2025</small></p>
        </div>
        <div className="receipt-stage">
          <div className="receipt">
            <div className="receipt-title"><span>Simon Zhu</span><span>Personal Homepage</span></div>
            <ul>
              {homeLinks.map((link, i) => (
                <li key={link.id}>
                  <a href={link.href} target={link.id === "email" ? undefined : "_blank"} rel="noopener noreferrer">
                    <span>0{i + 1}</span><strong>{link.name}</strong>{link.isNew && <em>New</em>}
                    <i /><span>{link.label}</span>↗
                  </a>
                </li>
              ))}
            </ul>
            <span className="receipt-corner tl" aria-hidden="true">+</span>
            <span className="receipt-corner tr" aria-hidden="true">+</span>
            <span className="receipt-corner bl" aria-hidden="true">+</span>
            <span className="receipt-corner br" aria-hidden="true">+</span>
          </div>
          <div className="scan" aria-hidden="true" />
        </div>
      </div>
    </section>
  )
}
