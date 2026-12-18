"use client"

import { useEffect, useRef } from "react"
import { clamp, smooth } from "@/lib/ascii"
import { homeLinks } from "@/lib/home-links"

export function Directory() {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const track = ref.current!
    const panel = track.querySelector<HTMLElement>(".summary")!
    const counter = panel.querySelector<HTMLElement>(".digits > span")!
    const ticket = panel.querySelector<HTMLElement>(".receipt")!
    const rows = ticket.querySelectorAll("li")
    const media = matchMedia("(prefers-reduced-motion: reduce)")
    let previousRoll = -1, previousArrival = -1

    function update() {
      const height = panel.offsetHeight
      const pinned = getComputedStyle(panel).position === "sticky"
      const offset = -track.getBoundingClientRect().top
      const roll = pinned ? clamp((offset / height + .23) / 1.05) : 1
      const arrival = pinned ? smooth((offset / height + .85) / .7) : 1
      if (roll === previousRoll && arrival === previousArrival) return
      previousRoll = roll
      previousArrival = arrival
      const value = roll * rows.length
      const digit = Math.floor(value)
      const advance = smooth((value - digit - .22) / .56)
      counter.style.transform = `translateY(-${digit + advance}em)`
      panel.style.setProperty("--roll", String(roll))
      panel.style.setProperty("--arrive", String(arrival))

      rows.forEach((row, i) => {
        row.toggleAttribute("data-lit", roll > 0 && roll < 1 && i === digit)
        row.toggleAttribute("data-offstage", value < i - .7 || arrival < .25)
        row.style.setProperty("--row", String(smooth(value - i + 1)))
      })
    }

    // A keyboard user can tab ahead of the scroll-driven reveal.
    function focus() {
      if (!document.activeElement?.matches(":focus-visible")) return
      if (getComputedStyle(panel).position !== "sticky") return
      if (track.getBoundingClientRect().top > -panel.offsetHeight * .82) {
        track.querySelector("#links")!.scrollIntoView({ behavior: "instant" })
        update()
      }
    }

    update()
    const resize = new ResizeObserver(update)
    resize.observe(track)
    window.addEventListener("scroll", update)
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
          <h2 id="links-title">Links <small className="caption">链接</small></h2>
          <div className="counter" aria-hidden="true">
            ~0<span className="digits">
              <span style={{ transform: `translateY(-${homeLinks.length}em)` }}>
                {Array.from({ length: homeLinks.length + 1 }, (_, n) => <span key={n}>{n}</span>)}
              </span>
            </span>
          </div>
          <p className="caption">Code &amp; Words <small>Est. 2025</small></p>
        </div>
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
          <div className="scan" />
        </div>
      </div>
    </section>
  )
}
