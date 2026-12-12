"use client"

import { useEffect, useState } from "react"
import { SceneAnchor } from "./scene-anchor"

export function SiteHeader() {
  const [time, setTime] = useState("")
  const [offset, setOffset] = useState("UTC+8")

  useEffect(() => {
    const update = () => {
      const now = new Date()
      setTime(
        now.toLocaleTimeString("zh-HK", {
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      )
      // 标签跟随访客本地时区，与上方时间一秒一同步（含小数时区，如 UTC+5:30）
      const offsetMinutes = -now.getTimezoneOffset()
      const sign = offsetMinutes >= 0 ? "+" : "-"
      const abs = Math.abs(offsetMinutes)
      const h = Math.floor(abs / 60)
      const m = abs % 60
      setOffset(`UTC${sign}${h}${m ? `:${String(m).padStart(2, "0")}` : ""}`)
    }
    update()
    const id = setInterval(update, 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <header className="fixed inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-5 md:px-10">
      <SceneAnchor href="#top" className="group flex items-center gap-3" aria-label="返回首頁">
        <span className="flex h-6 w-6 items-center justify-center border border-foreground/50 text-[11px] font-medium leading-none text-foreground/90 transition-colors group-hover:border-foreground">
          S
        </span>
        <span className="text-[11px] tracking-[0.35em] text-foreground/80 uppercase">
          Simon
        </span>
      </SceneAnchor>

      <div className="flex items-center gap-3 font-mono text-[10px] tracking-[0.25em] text-muted-foreground/70 uppercase">
        <SceneAnchor href="#links" aria-label="直達全部連結" className="-my-2.5 inline-flex min-h-11 items-center text-foreground/70 transition-colors hover:text-foreground">
          Links ↓
        </SceneAnchor>
        <span className="h-3 w-px bg-border" />
        <span suppressHydrationWarning>{time || "00:00:00"}</span>
        <span className="hidden min-[360px]:inline">{offset}</span>
      </div>
    </header>
  )
}
