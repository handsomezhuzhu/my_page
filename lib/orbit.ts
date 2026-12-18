import { atlas, clamp, noise, smooth } from "./ascii"

const phrase = "SIMON ZHU / CODE & WORDS <SIMON.ZHU /> "
const code = "{}[]01+*#@/<>"
const tau = Math.PI * 2

// Keep the same slots on each track at every zoom. Changing their number
// mid-dive would make entire words jump as the circumference grows.
function track(index: number) {
  const seed = noise(index * 741)
  const depth = clamp((index - 1) / 21)
  const size = .52 + .35 * depth
  const radius = index + .24
  const count = Math.round(tau * radius / (size * .61))
  const offset = Math.floor(seed * phrase.length)
  const slots = Array.from({ length: count }, (_, j) => {
    const angle = -tau * j / count
    const char = phrase[(offset + j) % phrase.length]
    return {
      x: Math.cos(angle), y: Math.sin(angle),
      glyph: char.charCodeAt(0) - 32,
      scatter: noise(index * 917 + j * 31),
    }
  })
  return { seed, slots, size, depth, radius }
}

type OrbitFrame = {
  width: number
  height: number
  left: number
  top: number
  shift: number
  time: number
  intro: number
  travel: number
  speed: number
  take: number
  aperture: number
  charge: number
  releaseAge: number
  strength: number
  pointerX: number
  pointerY: number
}

export function createOrbit(ctx: CanvasRenderingContext2D, footer: boolean, glyphs: HTMLCanvasElement) {
  const tracks: ReturnType<typeof track>[] = []
  const large = atlas(80)

  return function paint({
    width, height, left, top, shift, time, intro, travel, speed, take, aperture,
    charge, releaseAge, strength, pointerX, pointerY,
  }: OrbitFrame) {
    const cx = (width + left) / 2, cy = (height + top) / 2 + shift
    const extent = Math.hypot(width - cx, height - cy + 2 * shift)
    const ratio = ctx.canvas.width / width
    const base = footer ? Math.min(width < 900 ? 23.5 : 36, height * .046) : width < 900 ? 17 : 21.5
    const dive = Math.max(0, travel - .5)
    const zoom = dive ** 1.5
    const spacing = base * (1 + .4 * take + 3.55 * zoom)
    const rings = Math.ceil(extent / spacing) + 2
    const rush = clamp(Math.abs(speed) / 2.8)
    const twist = smooth((travel - .27) / 1.4)
    const release = strength * Math.exp(-releaseAge * 4)
    const pulse = strength * Math.exp(-releaseAge * 2)
    const cursor = Number.isFinite(pointerX) && travel < .65
    const tick = Math.floor(time * 24)
    ctx.resetTransform()
    ctx.globalAlpha = 1
    ctx.fillStyle = "#232323"
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    ctx.fillStyle = "#fff"
    ctx.imageSmoothingEnabled = false

    for (let i = 1; i <= rings; i++) {
      const { seed, slots, depth, radius, size } = tracks[i] ??= track(i)
      // The opening travels with the camera. Fade tracks as they reach
      // its rim, before the circular clip can cut through individual letters.
      const arrival = clamp((intro * 1.42 - radius * base / extent) / .42)
      const edge = smooth(arrival)
      if (!edge) continue
      const launch = (1 - edge) ** 2
      const releaseWave = Math.exp(-(((releaseAge * 2.2 - radius * base / extent) * 5) ** 2)) * pulse
      const r = spacing * radius * (1 - .18 * launch - charge * .075 + releaseWave * .14)
      const font = spacing * size
      const rim = smooth((r - aperture - .28 * font) / (.56 * font))
      if (!rim || r > extent + font * 2) continue
      const angle = seed * tau + time * (.035 + seed * .074) * (i % 3 ? 1 : -1)
        + (.38 * take + twist * 2.25) * (1.22 - depth * .64)
        + (charge + release) * (1.6 - depth) + launch * (1.5 + seed)
        + speed * .046 * (seed - .5)
      const ca = Math.cos(angle), sa = Math.sin(angle)
      const arc = time * .23 + seed * 17 + i * .4
      const drift = .34 * Math.sin(arc * .52) + .19 * Math.sin(i * .83 - time * .31)
      const phase = (footer ? .85 * Math.sin(time * .21) : twist * 3.6 + time * .085)
        + .24 * Math.sin(i * .33 + time * .28)
      const fx = Math.cos(phase), fy = Math.sin(phase)
      const sheet = font * ratio > 36 ? large : glyphs
      const atlasSize = sheet.height
      const dot = Math.max(1, font * ratio * .058)
      const opacity = edge * rim
      const clean = smooth((arrival - .24) / .76)
      const scramble = (1 - clean) * .86 + .56 * releaseWave
      const trail = rush * smooth(travel / .5) * (1 - smooth((travel - 1.4) / .45))
      for (const slot of slots) {
        const c = ca * slot.x - sa * slot.y, s = sa * slot.x + ca * slot.y
        const jitter = slot.scatter - .5
        const distance = r + jitter * font * scramble * 2.6
        let px = cx + distance * c, py = cy + distance * s
        if (px < left - font || px > width + font || py < top - font || py > height + font) continue

        // Slowly moving bands of type give way to dotted tracks. The
        // bright side swings around the centre as the camera dives.
        const band = .5 * (fx * c + fy * s) + .31 * Math.sin(arc + 3 * s + 1.7 * c)
          + drift + .21 * depth + .13 * take + .29 * releaseWave
        let light = smooth((band + .13 - .34 * slot.scatter) * 5)
        if (cursor) {
          const dx = px - pointerX, dy = py - pointerY
          const influence = clamp(1 - (dx * dx + dy * dy) / 18500) ** 2 * (1 - take)
          const repel = influence * (.2 + .56 * charge)
          px += dx * repel
          py += dy * repel
          light *= 1 - influence
        }
        const scrambled = slot.scatter < scramble
        if (light < .05 || (!slot.glyph && !scrambled)) {
          ctx.globalAlpha = opacity * (.27 + .31 * take + .28 * rush)
          ctx.fillRect(Math.round(px * ratio), Math.round(py * ratio), dot, dot)
          continue
        }
        const glyph = scrambled ? code.charCodeAt((tick + Math.floor(slot.scatter * 117)) % code.length) - 32 : slot.glyph
        const alpha = opacity * light * (.8 + .2 * depth)
        ctx.setTransform(s * ratio, -c * ratio, c * ratio, s * ratio, px * ratio, py * ratio)
        // Short, radial afterimages appear only on fast scrolls.
        if (trail > .12) {
          ctx.globalAlpha = alpha * trail * .24
          const offset = Math.sign(speed) * trail * font * .47
          ctx.drawImage(sheet, glyph * atlasSize, 0, atlasSize, atlasSize, -font / 2, -font / 2 - offset, font, font)
        }
        ctx.globalAlpha = alpha
        ctx.drawImage(sheet, glyph * atlasSize, 0, atlasSize, atlasSize, -font / 2, -font / 2, font, font)
        ctx.resetTransform()
      }
    }
    ctx.globalAlpha = 1
  }
}
