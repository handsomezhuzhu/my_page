"use client"

import { useEffect, useRef, useState } from "react"
import { homeLinks } from "@/lib/home-links"
import { RollingText } from "./rolling-text"

export function SiteHeader() {
  const [clock, setClock] = useState("")
  const [open, setOpen] = useState(false)
  const [current, setCurrent] = useState("")
  const menu = useRef<HTMLButtonElement>(null)
  const map = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const tick = () => {
      const now = new Date()
      const mins = -now.getTimezoneOffset()
      const mm = Math.abs(mins) % 60
      const zone = (mins < 0 ? "-" : "+") + Math.floor(Math.abs(mins) / 60) + (mm ? ":" + String(mm).padStart(2, "0") : "")
      setClock(now.toLocaleTimeString("zh-CN", { hour12: false }) + " UTC" + zone)
    }
    tick()
    const timer = setInterval(tick, 1000)
    const items = homeLinks.map(link => document.getElementById(link.id)!)
    const update = () => {
      const middle = innerHeight / 2
      setCurrent(items.find(item => {
        const box = item.getBoundingClientRect()
        return box.top <= middle && box.bottom > middle
      })?.id ?? "")
      const progress = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)
      map.current?.style.setProperty("--progress", String(progress))
    }
    update()
    window.addEventListener("scroll", update)
    window.addEventListener("resize", update)
    return () => {
      clearInterval(timer)
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
    }
  }, [])

  const ticker = `SIMON ZHU    /    EST. 2025    /    CODE & WORDS    /    ${clock}    /    `
  return (
    <>
      {open && <button aria-label="关闭导航" className="backdrop" onClick={() => setOpen(false)} />}
      <header className="dock" data-open={open} onKeyDown={e => {
        if (e.key === "Escape") {
          setOpen(false)
          menu.current?.focus()
        }
      }} onBlur={e => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}>
        <div className="dock-inner">
          <div className="dock-row">
            <a href="#top" className="monogram" aria-label="Simon 返回首页" onClick={() => setOpen(false)}>S</a>
            <button ref={menu} className="menu" aria-expanded={open} aria-controls="navigation" onClick={() => setOpen(!open)}>
              <span className="menu-brand">SIMON ZHU</span>
              <span className="menu-toggle">{open ? "CLOSE −" : "MENU +"}</span>
            </button>
            <nav id="navigation" aria-label="站点导航">
              <a href="#links" className="nav-links-jump" onClick={() => setOpen(false)}>
                <RollingText>Links</RollingText>
              </a>
              {homeLinks.map(link => (
                <a key={link.id} href={"#" + link.id} aria-current={current === link.id ? "location" : undefined}
                  onClick={() => setOpen(false)} className={link.isNew ? "new-dot" : ""}>
                  <RollingText>{link.name}</RollingText>
                </a>
              ))}
            </nav>
          </div>
          <div className="ticker"><div><span>{ticker}</span><span aria-hidden="true">{ticker}</span></div></div>
        </div>
      </header>
      <div className="map" ref={map}>
        <a href="#top" aria-label="返回首页"><i /><i /><i /></a>
        <a href="#links" aria-label="直达全部链接"><i /><i /><i /><i /><i /><i /><i /></a>
      </div>
    </>
  )
}
