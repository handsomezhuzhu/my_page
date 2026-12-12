"use client"

import { useCallback, useEffect, useState, type ReactNode } from "react"
import { CosmosField } from "./cosmos-field"

export function SceneIntro({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const onReady = useCallback(() => setReady(true), [])

  useEffect(() => {
    const timeout = window.setTimeout(() => setLeaving(true), 5_000)
    return () => window.clearTimeout(timeout)
  }, [])

  useEffect(() => {
    if (!ready) return
    let active = true
    const timer = window.setTimeout(async () => {
      await document.fonts.ready
      if (active) setLeaving(true)
    }, Math.max(0, 900 - performance.now()))
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [ready])

  useEffect(() => {
    if (!leaving) return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const timeout = window.setTimeout(() => setDismissed(true), reduced ? 0 : 650)
    return () => window.clearTimeout(timeout)
  }, [leaving])

  return (
    <div data-intro={dismissed ? "open" : leaving ? "leaving" : "waiting"}>
      <CosmosField onReady={onReady} />
      {!dismissed && (
        <div className="scene-loader" role="status" aria-hidden={leaving || undefined}>
          <span className="sr-only">載入中</span>
          <div className="particle-track" aria-hidden="true">
            {Array.from({ length: 48 }, (_, index) => (
              <i key={index} style={{ animationDelay: `${index * 19 - 780}ms` }} />
            ))}
          </div>
        </div>
      )}
      <div className="scene-content">{children}</div>
      <noscript>
        <style>{".scene-loader{display:none!important}.scene-content{visibility:visible!important}.scene-reveal{opacity:1!important;translate:none!important}html{overflow:auto!important}"}</style>
      </noscript>
    </div>
  )
}
