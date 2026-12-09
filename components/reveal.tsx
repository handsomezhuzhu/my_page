"use client"

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"

type RevealProps = {
  children: ReactNode
  className?: string
  /** 进入视口后的延迟（ms） */
  delay?: number
  trackHero?: boolean
  edge?: boolean
}

/** 按滚动方向揭幕；监听静止的外层，避免动画触发自身的出入场。 */
export function Reveal({ children, className = "", delay = 0, trackHero = false, edge = false }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState<"below" | "above" | "in" | "ready">("ready")

  useEffect(() => {
    const target = trackHero ? document.querySelector('[data-stage="galaxy"]') : ref.current
    if (!target || !("IntersectionObserver" in window)) {
      setPhase("in")
      return
    }
    setPhase("below")
    const observer = new IntersectionObserver(([entry]) => {
      setPhase(entry.isIntersecting ? "in" : entry.boundingClientRect.bottom < window.innerHeight / 2 ? "above" : "below")
    }, { rootMargin: edge ? "-9% 0px 0px" : "-17% 0px -17%" })
    observer.observe(target)
    return () => observer.disconnect()
  }, [trackHero, edge])

  return <div ref={ref} className={`text-reveal ${className}`} data-phase={phase} style={{ "--reveal-delay": `${Math.min(delay, 360)}ms` } as CSSProperties}>
    <div className="text-reveal-content">{children}</div>
  </div>
}
