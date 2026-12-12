"use client"

import type { ComponentPropsWithoutRef, MouseEvent } from "react"

// 页头提供跨屏直达，各屏底部的箭头仍使用原生连续滚动。
function navigate(event: MouseEvent<HTMLAnchorElement>, adjacent: boolean) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
  const { hash } = event.currentTarget
  const target = document.getElementById(hash.slice(1))
  if (!target) return
  event.preventDefault()

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  const jump = () => {
    if (location.hash !== hash) history.pushState(null, "", hash)
    target.scrollIntoView({ behavior: adjacent && !reduced ? "smooth" : "instant", block: "start" })
    target.focus({ preventScroll: true })
  }

  if (adjacent || reduced) {
    jump()
    return
  }

  const revealLinks = () => {
    if (hash !== "#links") return
    target.querySelectorAll(".link-scroll-heading > div, li").forEach((row, index) => {
      row.animate(
        [{ opacity: 0, translate: "0 1.5rem" }, { opacity: 1, translate: "0 0" }],
        { duration: 480, delay: index * 42, easing: "cubic-bezier(.22,.61,.36,1)", fill: "backwards" },
      )
    })
  }

  if (!document.startViewTransition) {
    jump()
    revealLinks()
    return
  }

  const transition = document.startViewTransition(jump)
  // 连续点击可能使浏览器跳过前一次过渡。
  transition.ready.then(revealLinks, () => {})
}

type SceneAnchorProps = ComponentPropsWithoutRef<"a"> & { adjacent?: boolean }

export function SceneAnchor({ adjacent = false, ...props }: SceneAnchorProps) {
  return <a {...props} onClick={(event) => navigate(event, adjacent)} />
}
