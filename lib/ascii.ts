export const clamp = (x: number) => Math.max(0, Math.min(x, 1))
export function smooth(x: number) {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}

// Stable noise keeps a character in its cell until the next deliberate change.
export function noise(n: number) {
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

// Cache one row of glyphs instead of shaping thousands of strings every frame.
export function atlas(size: number, font = size + "px Consolas, 'Courier New', monospace", readback = false) {
  const sheet = document.createElement("canvas")
  sheet.width = size * 95
  sheet.height = size
  const ctx = sheet.getContext("2d", { willReadFrequently: readback })!
  ctx.fillStyle = "white"
  ctx.font = font
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  for (let i = 0; i < 95; i++) {
    ctx.fillText(String.fromCharCode(32 + i), (i + 0.5) * size, size * 0.54)
  }
  return sheet
}

type Frame = (width: number, height: number, time: number, reduced: boolean) => void

export function animate(canvas: HTMLCanvasElement, draw: Frame, fps: number) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)")
  let visible = false
  let frame = 0
  let last = 0
  let force = true
  function refresh() {
    if (visible && !frame) frame = requestAnimationFrame(paint)
  }
  function paint(now: number) {
    frame = 0
    if (!visible) return
    if (!motion.matches) refresh()
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    const maxRatio = w < 900 ? 1.5 : 2
    const ratio = Math.min(devicePixelRatio, maxRatio, 2560 / Math.max(w, h))
    const width = Math.round(w * ratio), height = Math.round(h * ratio)
    const resized = canvas.width !== width || canvas.height !== height
    if (resized) {
      canvas.width = width
      canvas.height = height
    }
    const targetFps = w < 900 ? Math.min(fps, 40) : fps
    if (!force && !resized && !motion.matches && now - last < 1000 / targetFps - 1) return
    force = false
    last = now
    draw(w, h, motion.matches ? 0 : now * 0.001, motion.matches)
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) force = true
    refresh()
  }, { rootMargin: "200px 0px" })
  observer.observe(canvas)
  const resize = new ResizeObserver(() => {
    force = true
    refresh()
  })
  resize.observe(canvas)
  motion.addEventListener("change", refresh)
  window.addEventListener("scroll", refresh, { passive: true })
  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    resize.disconnect()
    motion.removeEventListener("change", refresh)
    window.removeEventListener("scroll", refresh)
  }
}
