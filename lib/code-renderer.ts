import { atlas, clamp, noise, smooth } from "./ascii"
import { glyphBuffer } from "./glyph-buffer"
import { homeLinks } from "./home-links"
import { GlyphFlow } from "./glyph-flow"
import { drawSymbol } from "./symbols"

const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ@%&/+#*.-:;<>"
export const words = homeLinks.map(link =>
  link.name.toUpperCase() + " / " + link.href.replace(/^https?:\/\//, "").toUpperCase()
).join("    ") + "    SIMON ZHU    CODE & WORDS    EST. 2025    "

type Frame = {
  w: number; h: number; time: number; position: number; speed: number
  pointer: { x: number; y: number } | null
}

export const stacked = (w: number, h: number) => w <= 480 || (w < 900 && h >= 560)

function createPrinter(ctx: CanvasRenderingContext2D, font: number, cols: number, rows: number, dx: number, dy: number) {
  const { width, height } = ctx.canvas
  const mono = getComputedStyle(document.body).getPropertyValue("--mono")
  const buffer = glyphBuffer(width, height, 255)
  const sheet = atlas(font, mono ? `320 ${font}px ${mono}, monospace` : undefined, true)
  const stamp = buffer.typeface(sheet)
  const origins = Int32Array.from({ length: cols * rows }, (_, i) => {
    const x = Math.round((i % cols + .5) * dx - font / 2)
    const y = Math.round((Math.floor(i / cols) + .5) * dy - font / 2)
    return y * width + x
  })
  return (letters: Uint8Array, brightness: Float32Array) => {
    buffer.reset()
    for (let i = 0; i < letters.length; i++) {
      if (brightness[i] < .01) continue
      stamp(letters[i], origins[i], Math.min(1, brightness[i]))
    }
    ctx.putImageData(buffer.frame, 0, 0)
  }
}

function grid(ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number) {
  const compact = stacked(w, h)
  const cols = Math.max(1, Math.round(compact ? w / 6 : Math.min(235, w / 7.5)))
  const dx = w / cols
  const rows = Math.max(1, Math.round(h / (dx * 1.86)))
  const dy = h / rows
  const size = Math.min(w * (compact ? 1.04 : .546), h * (compact ? .53 : .94))
  const cx = w * (compact ? .5 : .735), cy = h * (compact ? .665 : .51)
  const font = Math.round(dx * 1.5 * dpr)
  const print = createPrinter(ctx, font, cols, rows, dx * dpr, dy * dpr)
  const flow = new GlyphFlow(cols * rows)
  const grain = Float32Array.from({ length: cols * rows }, (_, i) => noise(i * 37))
  const brightness = new Float32Array(cols * rows)
  const letters = new Uint8Array(cols * rows)
  // Both low-resolution shapes share one readback. Their grayscale pixels
  // are light levels for the glyphs, not images drawn on the final canvas.
  const mask = document.createElement("canvas")
  mask.width = 2 * cols
  mask.height = rows
  const pen = mask.getContext("2d", { willReadFrequently: true })!
  function project(index: number, t: number, side: number, offset: number) {
    const scale = size * (1 - Math.abs(offset) * .2)
    pen.setTransform(scale / (100 * dx), 0, 0, scale / (100 * dy),
      (cx - scale / 2) / dx + side * cols, (cy - scale / 2 + size * offset * .19) / dy)
    drawSymbol(pen, homeLinks[index].shape, t)
  }
  return { w, h, dpr, compact, dx, dy, cols, rows, print, grain, flow, pen, project, brightness, letters }
}

export function createCodeRenderer(ctx: CanvasRenderingContext2D) {
  let cells: ReturnType<typeof grid> | undefined
  function render({ w, h, time, position, speed, pointer }: Frame) {
    const dpr = ctx.canvas.width / w
    if (!cells || cells.w !== w || cells.h !== h || cells.dpr !== dpr) cells = grid(ctx, w, h, dpr)
    const { compact, dx, dy, cols, rows, print, grain, flow, pen, project } = cells
    const { brightness, letters } = cells
    const last = homeLinks.length - 1
    const p = Math.min(last, Math.max(0, position))
    const current = Math.floor(p)
    const next = Math.min(current + 1, last)
    const mix = smooth((p - current - .12) / .76)
    const moving = mix > 0 && mix < 1
    const end = Math.abs(position - p)
    const rush = clamp(Math.abs(speed) / 3.5)
    const direction = Math.tanh(speed)
    pen.resetTransform()
    pen.clearRect(0, 0, cols * 2, rows)
    if (mix < 1) project(current, time, 0, -mix)
    if (mix > 0) project(next, time, 1, 1 - mix)
    const ink = pen.getImageData(0, 0, 2 * cols, rows).data
    const displace = flow.step(w, h, time, pointer)
    const tick = Math.floor(time * 13)
    brightness.fill(0)

    for (let row = 0; row < rows; row++) {
      const y = (row + .5) * dy
      const v = y / h
      const seed = noise(row * 83)
      const drift = Math.floor((time * (.7 + seed * 1.8) + position * (5 + seed * 10)) * (seed < .38 ? -1 : 1))
      const start = (Math.floor(seed * words.length) + drift % words.length + words.length) % words.length
      const wave = Math.sin(v * 8.7 - time * .95 + p)
      const light = .5 + .5 * Math.cos(time * 1.4 - v * 8 + p * 4)
      const front = mix * 1.86 - (1 - v) * .62 + .082 * wave - .08
      const edge = position < 0 ? 1 - v : v
      for (let col = 0; col < cols; col++) {
        const id = row * cols + col
        const x = (col + .5) * dx
        const u = x / w
        const rand = grain[id]
        const k = (row * cols * 2 + col) * 4
        const a = ink[k] * ink[k + 3] / 65025
        const b = ink[k + cols * 4] * ink[k + cols * 4 + 3] / 65025
        // A travelling, irregular boundary retains recognizable pieces
        // of both shapes. Scrolling back restores the same cells.
        const blend = moving ? smooth((front + (u - .65) * .35 + (rand - .5) * .26 - .24) / .49) : mix
        const crest = 4 * blend * (1 - blend)
        // The first and last shapes break apart from the exposed edge
        // of the grid. The wave bends as it meets the circular lettering.
        const curve = edge * .37 + (u - .5) ** 2 * .65 + wave * .044
        const emerge = end < .03 ? 1 : 1 - smooth((end - .03 - Math.max(0, curve + (rand - .5) * .13)) / .36)
        const shape = (a + (b - a) * blend) * emerge
        const side = smooth(((compact ? v : u) - .28) * 2.7)
        const sweep = (crest + 4 * emerge * (1 - emerge) * .8) * side
        const motion = displace?.(id, x, y)
        const pointerLight = motion?.hover ?? 0
        const pulse = motion?.burst ?? 0
        const dust = noise(id * 17 + tick)
        const spray = Math.max(sweep * (.56 + .44 * rush), pulse)
        const shift = sweep * (1 - rand) * (.05 + .09 * rush)
        const px = x + (motion?.dx ?? 0) + (noise(id + 77) - .5) * shift * w
        const py = y + (motion?.dy ?? 0) - shift * h * direction
        if (px < 0 || px >= w || py < 0 || py >= h) continue

        const highlight = .5 + .5 * Math.sin(u * 14 - time * .92 + wave * 2 + p * 3)
        const ambient = .032 + .02 * highlight
        const depth = .6 + .31 * light + .23 * highlight
        const glint = Math.max(0, 6 * highlight - 5) ** 3 * .29
        const shading = shape * (.72 + .45 * shape) * (depth + glint) * (.75 + .32 * rand)
        const displaced = pointerLight * .28 * dust + spray * (.15 + .89 * dust)
        const alpha = (ambient + shading * (1 - .74 * spray) + displaced) * (1 - .72 * pointerLight)
        const disrupted = Math.max(spray, pointerLight, shape * .075)
        const char = dust < disrupted * .91
          ? alphabet[Math.floor(noise(id + tick * 191) * alphabet.length)]
          : words[(start + col) % words.length]
        if (char === " ") continue
        const target = Math.floor(py / dy) * cols + Math.floor(px / dx)
        // A displaced glyph can land on an occupied cell. Only the
        // brighter character is printed; stacking would make a white halo.
        if (alpha > brightness[target]) {
          brightness[target] = alpha
          letters[target] = char.charCodeAt(0) - 32
        }
      }
    }
    print(letters, brightness)
  }

  return {
    render,
    burst(x: number, y: number) { cells?.flow.burst(x, y, performance.now() * .001) },
  }
}
