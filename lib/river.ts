import { clamp, noise, smooth } from "./ascii"
import { glyphBuffer } from "./glyph-buffer"

// The water only reaches the lower part of the viewport. Composite that
// strip into the same circular clip as the verse while the ring opens.
function createStrip(width: number, height: number) {
  const surface = document.createElement("canvas")
  surface.width = width
  surface.height = height
  const ctx = surface.getContext("2d")!
  const buffer = glyphBuffer(width, height, 35)
  const fonts: ReturnType<typeof buffer.typeface>[] = []
  return { surface, ctx, buffer, fonts }
}

// Thin strands of type, like the strings of a pipa. The back rows are
// smaller and closer together, and move more slowly than the near rows.
export function createRiver(ctx: CanvasRenderingContext2D, glyphs: HTMLCanvasElement) {
  let strip: ReturnType<typeof createStrip> | undefined
  const marks = " .-~:+=/|{}<>*"
  const letters = "SIMON ZHU  /  CODE & WORDS  //  "
  const phase = Array.from({ length: 48 }, (_, i) => noise(i * 23))

  return (w: number, h: number, time: number, reveal: number, exit: number, mx: number, my: number) => {
    const opacity = smooth((reveal - .25) / .63) * (1 - smooth((exit - .58) / .42))
    if (!opacity) return
    const { width, height } = ctx.canvas
    const top = Math.floor(height * .56)
    const ratio = width / w
    if (!strip || strip.surface.width !== width || strip.surface.height !== height - top) {
      strip = createStrip(width, height - top)
    }
    const { buffer, fonts, surface } = strip
    buffer.reset()
    const lines = Math.min(phase.length, Math.round(h / 22))
    const unit = Math.min(w * .19, h * .155)
    for (let i = 0; i < lines; i++) {
      const z = i / lines
      const size = 7 + z * 6
      const font = Math.max(1, Math.round(size * ratio))
      const stamp = fonts[font] ??= buffer.typeface(glyphs, font)
      const step = size * .82
      const scroll = time * (1.5 + 2.5 * z) + phase[i] * 20 + exit * 28
      const offset = scroll % 1
      const base = h * (.813 + .27 * z * z + .1 * (1 - reveal)) + exit * z * unit * .5
      const speed = time * .46 - z * 2.8
      const seed = Math.round(phase[i] * 50)
      for (let j = -1; j * step < w; j++) {
        const x = (j + offset) * step
        const u = x / w
        const crest = Math.sin(u * 8.6 + speed) * .47 + Math.sin(u * 15 - time * .31 + z * 5) * .23
        const swell = Math.cos(u * 5 + z * 3.2 - time * .27) * .14
        const pointer = clamp(1 - Math.abs(x - mx) / 225) ** 2 * clamp(1 - Math.abs(my - base) / 270)
        const y = base + unit * (crest + swell - .51 * pointer * Math.sin(z * 5))
        const px = Math.round(x * ratio), py = Math.round(y * ratio) - top
        if (py < 0 || py >= surface.height || px < 0 || px + font > width) continue
        const k = j - Math.floor(scroll) + seed
        const grain = noise(i * 9049 + k)
        const index = Math.floor((.5 - crest + .45 * (grain - .5)) * marks.length)
        const char = i % 7 === 0 ? letters[((k % letters.length) + letters.length) % letters.length]
          : marks[Math.max(1, Math.min(index, marks.length - 1))]
        const clear = smooth((y / h - .742 + Math.abs(u - .5) * .26) / .087)
        const alpha = (.115 + z * .32 + pointer * .23) * (.5 + grain * .5) * clear
        if (alpha > .005) stamp(char.charCodeAt(0) - 32, py * width + px, alpha)
      }
    }
    strip.ctx.putImageData(buffer.frame, 0, 0)
    ctx.resetTransform()
    ctx.globalAlpha = opacity
    ctx.drawImage(surface, 0, top)
  }
}
