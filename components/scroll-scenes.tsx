"use client"

import { useEffect, useRef, type ReactNode } from "react"

export function ScrollScenes({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = ref.current!
    const items = Array.from(root.querySelectorAll<HTMLElement>('[data-scrub]'))
    const poem = root.querySelector<HTMLElement>('#motto')!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const clamp = (n: number) => Math.min(1, Math.max(0, n))
    let frame = 0
    const update = () => {
      frame = 0
      if (motion.matches) return
      const h = window.innerHeight
      const remaining = Math.max(0, document.documentElement.scrollHeight - h - window.scrollY)
      const scene = (.5 * h - poem.getBoundingClientRect().top) / (.85 * h)
      const values = items.map(el => {
        const rect = el.getBoundingClientRect()
        switch (el.dataset.scrub) {
          case 'poem': return clamp(scene)
          case 'label': return clamp((scene + .32) * 4)
          case 'credit': return clamp((scene - .87) * 5)
          case 'link': {
            const distance = .85 * h - rect.top
            return clamp(distance / Math.max(1, Math.min(.42 * h, distance + remaining)))
          }
          default: {
            const distance = h - rect.top
            return clamp(distance / Math.max(1, Math.min(.28 * h, distance + remaining)))
          }
        }
      })
      items.forEach((el, i) => el.style.setProperty('--progress', String(values[i])))
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    const resize = new ResizeObserver(schedule)
    resize.observe(root)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    motion.addEventListener('change', schedule)
    return () => {
      resize.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      motion.removeEventListener('change', schedule)
    }
  }, [])
  return <div ref={ref}>{children}</div>
}
