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
  return (letters: Uint8Array, brightness: Float32Array, accents: Uint8Array) => {
    buffer.reset()
    for (let i = 0; i < letters.length; i++) {
      if (brightness[i] < .01) continue
      stamp(letters[i], origins[i], Math.min(1, brightness[i]), accents[i] === 1)
    }
    ctx.putImageData(buffer.frame, 0, 0)
  }
}

function grid(ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number) {
  const compact = stacked(w, h)
  const cols = Math.max(1, Math.round(compact ? w / 6.6 : Math.min(235, w / 7.5)))
  const dx = w / cols
  const rows = Math.max(1, Math.round(h / (dx * 1.86)))
  const dy = h / rows
  // Keep desktop sculptures clear of top dock; keep mobile sculptures crisp
  // and fully framed between the top heading and bottom chapter HUD.
  const size = Math.min(w * (compact ? .82 : .505), h * (compact ? .43 : .82))
  const cx = w * (compact ? .5 : .73), cy = h * (compact ? .655 : .545)
  const font = Math.round(dx * 1.5 * dpr)
  const print = createPrinter(ctx, font, cols, rows, dx * dpr, dy * dpr)
  const flow = new GlyphFlow(cols * rows)
  const grain = Float32Array.from({ length: cols * rows }, (_, i) => noise(i * 37))
  const brightness = new Float32Array(cols * rows)
  const letters = new Uint8Array(cols * rows)
  const accents = new Uint8Array(cols * rows)
  // Both low-resolution shapes share one readback. Their grayscale pixels
  // are light levels for the glyphs, not images drawn on the final canvas.
  const mask = document.createElement("canvas")
  mask.width = 2 * cols
  mask.height = rows
  const pen = mask.getContext("2d", { willReadFrequently: true })!
  function project(index: number, t: number, side: number, offset: number) {
    const scale = size * (1 - Math.abs(offset) * .18)
    pen.setTransform(scale / (100 * dx), 0, 0, scale / (100 * dy),
      (cx - scale / 2) / dx + side * cols, (cy - scale / 2 + size * offset * .19) / dy)
    drawSymbol(pen, homeLinks[index].shape, t)
  }
  return { w, h, dpr, compact, dx, dy, cols, rows, print, grain, flow, pen, project, brightness, letters, accents }
}

export function createCodeRenderer(ctx: CanvasRenderingContext2D) {
  let cells: ReturnType<typeof grid> | undefined
  function render({ w, h, time, position, speed, pointer }: Frame) {
    const dpr = ctx.canvas.width / w
    if (!cells || cells.w !== w || cells.h !== h || cells.dpr !== dpr) cells = grid(ctx, w, h, dpr)
    const { compact, dx, dy, cols, rows, print, grain, flow, pen, project } = cells
    const { brightness, letters, accents } = cells
    const last = homeLinks.length - 1
    const p = Math.min(last, Math.max(0, position))
    const current = Math.floor(p)
    const next = Math.min(current + 1, last)
    const mix = smooth((p - current - .12) / .76)
    const moving = mix > 0 && mix < 1
    const end = Math.abs(position - p)
    const entering = position < 0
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
    accents.fill(0)

    for (let row = 0; row < rows; row++) {
      const y = (row + .5) * dy
      const v = y / h
      const seed = noise(row * 83)
      const drift = Math.floor((time * (.7 + seed * 1.8) + position * (5 + seed * 10)) * (seed < .38 ? -1 : 1))
      const start = (Math.floor(seed * words.length) + drift % words.length + words.length) % words.length
      const wave = Math.sin(v * 8.7 - time * .95 + p)
      const light = .5 + .5 * Math.cos(time * 1.4 - v * 8 + p * 4)
      const front = mix * 1.86 - (1 - v) * .62 + .082 * wave - .08
      const edge = entering ? 1 - v : v
      for (let col = 0; col < cols; col++) {
        const id = row * cols + col
        const x = (col + .5) * dx
        const u = x / w
        const rand = grain[id]
        const k = (row * cols * 2 + col) * 4
        const a = ink[k] * ink[k + 3] / 65025
        const b = ink[k + cols * 4] * ink[k + cols * 4 + 3] / 65025
        // A travelling, irregular boundary retains recognizable pieces of both shapes.
        const blend = moving ? smooth((front + (u - .65) * .35 + (rand - .5) * .26 - .24) / .49) : mix
        const crest = 4 * blend * (1 - blend)
        // Entering from Links: a radial/diagonal assembly wave sweeps across the
        // sculpture so glyphs lock cleanly into the rotating 3D cube.
        const curve = entering
          ? edge * .44 + (u - .72) ** 2 * .72 + wave * .05
          : edge * .37 + (u - .5) ** 2 * .65 + wave * .044
        const emerge = end < .02 ? 1 : 1 - smooth((end - .02 - Math.max(0, curve + (rand - .5) * .15)) / .34)
        const emergeCrest = 4 * emerge * (1 - emerge)
        const shape = (a + (b - a) * blend) * emerge
        const side = smooth(((compact ? v : u) - .26) * 2.7)
        const sweep = (crest + emergeCrest * (entering ? 1.15 : .8)) * side
        const motion = displace?.(id, x, y)
        const pointerLight = motion?.hover ?? 0
        const pulse = motion?.burst ?? 0
        const dust = noise(id * 17 + tick)
        const spray = Math.max(sweep * (.58 + .42 * rush), pulse)
        const shift = sweep * (1 - rand) * (.055 + .095 * rush)
        // During initial entry from Links, glyphs stream slightly inward from above.
        const entryPull = entering ? emergeCrest * (1 - rand) * .042 : 0
        const px = x + (motion?.dx ?? 0) + (noise(id + 77) - .5) * shift * w
        const py = y + (motion?.dy ?? 0) - shift * h * direction - entryPull * h
        if (px < 0 || px >= w || py < 0 || py >= h) continue

        const highlight = .5 + .5 * Math.sin(u * 14 - time * .92 + wave * 2 + p * 3)
        const ambient = compact ? (.02 + .014 * highlight) : (.034 + .022 * highlight)
        const depth = (compact ? .74 : .62) + .31 * light + .23 * highlight
        const glint = Math.max(0, 6 * highlight - 5) ** 3 * .29
        const shading = shape * ((compact ? .88 : .74) + .45 * shape) * (depth + glint) * (.78 + .28 * rand)
        const displaced = pointerLight * .28 * dust + spray * (.16 + .92 * dust)
        const alpha = (ambient + shading * (1 - .7 * spray) + displaced) * (1 - .72 * pointerLight)
        const disrupted = Math.max(spray, pointerLight, shape * .075)
        const char = dust < disrupted * .91
          ? alphabet[Math.floor(noise(id + tick * 191) * alphabet.length)]
          : words[(start + col) % words.length]
        if (char === " ") continue
        const target = Math.floor(py / dy) * cols + Math.floor(px / dx)
        if (alpha > brightness[target]) {
          brightness[target] = alpha
          letters[target] = char.charCodeAt(0) - 32
          // Restrained warm-amber spark on ~4% of active wave-crest or burst cells.
          const sparkZone = Math.max(crest * side, emergeCrest * side, pulse)
          accents[target] = sparkZone > .62 && noise(id * 29 + tick * 7) > .945 ? 1 : 0
        }
      }
    }
    print(letters, brightness, accents)
  }

  return {
    render,
    burst(x: number, y: number) { cells?.flow.burst(x, y, performance.now() * .001) },
  }
}
