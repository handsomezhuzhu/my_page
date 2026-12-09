"use client"

import { useCallback, useEffect, useState, type ReactNode } from "react"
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
  return <div data-intro={open ? "open" : "waiting"}>
    <CosmosField onReady={onReady} />
    {!open && <div className="scene-loader fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background text-foreground" role="status">
      <span aria-hidden="true" className="font-serif text-5xl tracking-widest">SZ</span>
      <span aria-hidden="true" className="loading-track my-6 h-px w-24 overflow-hidden bg-foreground/20" />
      <span className="font-mono text-sm tracking-widest">正在准备星场</span>
    </div>}
    <div className="scene-content">{children}</div>
    <noscript><style>{'.scene-loader{display:none!important}.scene-content{visibility:visible!important}html{overflow:auto!important}'}</style></noscript>
  </div>
}
