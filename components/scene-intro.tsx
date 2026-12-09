"use client"

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { CosmosField } from "./cosmos-field"

export function SceneIntro({ children }: { children: ReactNode }) {
  const [frameReady, setFrameReady] = useState(false)
  const [open, setOpen] = useState(false)
  const onReady = useCallback(() => setFrameReady(true), [])
  useEffect(() => {
    const timeout = window.setTimeout(() => setOpen(true), 5000)
    return () => clearTimeout(timeout)
  }, [])
  useEffect(() => {
    if (!frameReady) return
    let active = true
    const timer = window.setTimeout(async () => {
      await document.fonts.ready
      if (active) setOpen(true)
    }, Math.max(0, 900 - performance.now()))
    return () => { active = false; clearTimeout(timer) }
  }, [frameReady])
  const loader = useRef<HTMLDivElement>(null)
  const [dismissed, setDismissed] = useState(false)
  useEffect(() => {
    const layer = loader.current
    if (!open || !layer) return
    if (!layer.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDismissed(true)
      return
    }
    const duration = 640
    const fade = layer.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration, easing: 'ease-in-out', fill: 'forwards',
    })
    const drift = layer.querySelector('.particle-track')?.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.4, 1.8)' }],
      { duration, easing: 'cubic-bezier(.25,.55,.35,1)', fill: 'forwards' },
    )
    fade.onfinish = () => setDismissed(true)
    const fallback = window.setTimeout(() => setDismissed(true), duration + 150)
    return () => { clearTimeout(fallback); fade.cancel(); drift?.cancel() }
  }, [open])
  return <div data-intro={open ? (dismissed ? "open" : "leaving") : "waiting"}>
    <CosmosField onReady={onReady} />
    {!dismissed && <div ref={loader} aria-hidden={open || undefined} style={{ pointerEvents: open ? 'none' : undefined }} className="scene-loader fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background text-foreground" role="status">
      <span className="sr-only">加载中</span>
      <div aria-hidden="true" className="particle-track">
        {Array.from({ length: 48 }, (_, i) => (
          <i key={i} style={{ animationDelay: `${i * 19 - 780}ms` }} />
        ))}
      </div>
    </div>}
    <div className="scene-content">{children}</div>
    <noscript><style>{'.scene-loader{display:none!important}.scene-content{visibility:visible!important}html{overflow:auto!important}'}</style></noscript>
  </div>
}
