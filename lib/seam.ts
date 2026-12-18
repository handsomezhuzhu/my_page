import { clamp, noise, smooth } from "./ascii"

export const seamTokens = [
  "SIMON ZHU",
  "01 GITHUB",
  "02 BLOG",
  "03 RANK",
  "04 ABOUT",
  "05 STATUS",
  "06 FILE",
  "07 EMAIL",
  "CODE & WORDS",
  "EST. 2025",
  "LINKS / 07",
  "INDEX",
  "ARCHIVE",
  "NEXT 16",
]

export const curtainTokens = [
  "LINKS / 07",
  "01 GITHUB",
  "02 BLOG",
  "03 RANK",
  "04 ABOUT",
  "05 STATUS",
  "06 FILE",
  "07 EMAIL",
  "SIMON ZHU",
  "CODE & WORDS",
  "EST. 2025",
  "DIRECTORY",
]

const emberChars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ/:+-.*<>#@"
const ambientStream =
  "SIMON ZHU   /   CODE & WORDS   /   01 GITHUB   /   02 BLOG   /   03 RANK   /   04 ABOUT   /   05 STATUS   /   06 FILE   /   07 EMAIL   /   EST. 2025   /   "

export function monoFont(sizePx: number, weight = 600) {
  const family = typeof document !== "undefined"
    ? getComputedStyle(document.body).getPropertyValue("--mono").trim()
    : ""
  return `${weight} ${sizePx}px ${family ? `${family}, ` : ""}Consolas, "Courier New", monospace`
}

// Compute a crisp architectural stair-stepped skyline (integer row offsets
// per column) so boundaries form bold pixel plateaus instead of fuzzy sine noise.
export function buildSkyline(cols: number, amplitude: number, phase: number, seed: number) {
  const rows = new Int16Array(cols)
  let col = 0
  let block = 0
  while (col < cols) {
    const span = 2 + Math.floor(noise(block * 43 + seed) * 6)
    const center = (col + span * .5) / Math.max(1, cols)
    const macro =
      Math.sin(center * 11.4 + phase) * .48 +
      Math.cos(center * 23.7 - phase * .72 + seed * .13) * .28 +
      Math.sin(center * 5.2 + phase * .45) * .24
    const step = (noise(block * 97 + seed * 7) - .5) * 1.15
    const baseRow = Math.round((macro * .72 + step * .42) * amplitude)
    for (let k = 0; k < span && col + k < cols; k++) {
      const notch = noise((col + k) * 31 + seed * 11) > .84
        ? (noise((col + k) * 59 + seed) > .5 ? 1 : -1)
        : 0
      rows[col + k] = baseRow + notch
    }
    col += span
    block++
  }
  return rows
}

type SkylineDecorOptions = {
  ctx: CanvasRenderingContext2D
  w: number
  h: number
  dx: number
  dy: number
  cols: number
  midY: number
  skyline: Int16Array
  darkBelow: boolean
  lightColor: string
  darkColor: string
  lightInk: string
  darkInk: string
  tokens: string[]
  time: number
  seed: number
  emberSpanRows: number
  showAmber?: boolean
  // Optional vertical clip limits to prevent embers spilling past canvas bounds.
  minY?: number
  maxY?: number
}

// Paint crisp inverted token highlight blocks along the skyline ridge plus
// sparse drifting ASCII embers radiating cleanly into both light and dark zones.
export function paintSkylineDecor({
  ctx, w, h, dx, dy, cols, midY, skyline, darkBelow,
  lightColor, darkColor, lightInk, darkInk, tokens,
  time, seed, emberSpanRows, showAmber = true, minY = 0, maxY = h,
}: SkylineDecorOptions) {
  const tick = Math.floor(time * 4.5)
  const fontSize = Math.max(9, Math.round(dx * 1.46))
  ctx.font = monoFont(fontSize, 600)
  ctx.textBaseline = "middle"
  ctx.textAlign = "center"

  // 1. Sparse drifting ASCII embers above and below the ridge.
  const emberFont = monoFont(Math.max(8, Math.round(dx * 1.32)), 500)
  ctx.font = emberFont
  for (let col = 0; col < cols; col++) {
    const ridgeY = midY + skyline[col] * dy
    const x = (col + .5) * dx
    for (let offset = -emberSpanRows; offset <= emberSpanRows; offset++) {
      if (offset === 0) continue
      const dist = Math.abs(offset)
      const y = ridgeY + (offset - .5) * dy
      if (y < minY + dy * .3 || y > maxY - dy * .3) continue
      const inDark = darkBelow ? offset > 0 : offset < 0
      // Keep light-side embers airy & sculptural, dark-side embers subtly denser near ridge.
      const density = (inDark ? .34 : .28) * Math.exp(-dist * (inDark ? .34 : .32))
      const cellId = col * 193 + (offset + 64) * 37 + seed * 17
      const r = noise(cellId)
      if (r > density) continue
      const mutate = noise(cellId + tick * 13) > .84 ? tick : 0
      const ch = emberChars[Math.floor(noise(cellId * 7 + mutate * 29) * emberChars.length)]
      const alpha = clamp((1 - dist / (emberSpanRows + 1)) * (inDark ? .55 : .48) * (.55 + .45 * noise(cellId + 5)))
      ctx.globalAlpha = alpha
      ctx.fillStyle = inDark ? darkInk : lightInk
      ctx.fillText(ch, x, y)
    }
  }

  // 2. Crisp inverted rectangular token blocks hugging the jagged ridge.
  ctx.globalAlpha = 1
  ctx.font = monoFont(fontSize, 600)
  const narrow = w < 900
  const pool = narrow ? tokens.filter(t => t.length <= 10) : tokens
  const activeTokens = pool.length ? pool : tokens
  let col = 1 + Math.floor(noise(seed * 19) * 3)
  let tokenIdx = 0
  while (col < cols - 4) {
    const gap = (narrow ? 6 : 3) + Math.floor(noise(tokenIdx * 53 + seed * 13) * (narrow ? 9 : 8))
    const token = activeTokens[Math.floor(noise(tokenIdx * 89 + seed * 23) * activeTokens.length)]
    const len = Math.min(token.length, cols - col - 1)
    if (len >= 3) {
      const anchorCol = Math.min(cols - 1, col + Math.floor(len * .5))
      const ridgeRow = skyline[anchorCol]
      const sideRoll = noise(tokenIdx * 131 + seed * 31)
      // Place slightly above or below the ridge so tokens interlock across the boundary.
      const rowShift = sideRoll < .46 ? -1 : sideRoll < .78 ? 0 : sideRoll < .92 ? 1 : -2
      const y = midY + (ridgeRow + rowShift) * dy
      if (y >= minY && y + dy <= maxY) {
        const inDarkZone = darkBelow ? rowShift >= 0 : rowShift < 0
        const isAmber = showAmber && noise(tokenIdx * 211 + seed * 41) > .91 && len <= 8
        const blockBg = isAmber ? "#ffa000" : inDarkZone ? lightColor : darkColor
        const blockFg = isAmber ? "#141414" : inDarkZone ? lightInk : darkInk

        // Draw crisp stepped block background.
        ctx.fillStyle = blockBg
        ctx.fillRect(Math.floor(col * dx), Math.floor(y), Math.ceil(len * dx) + 1, Math.ceil(dy) + 1)

        // Draw crisp monospace token glyphs inside the block.
        ctx.fillStyle = blockFg
        const scrambleChance = noise(tokenIdx * 71 + tick) > .94
        for (let k = 0; k < len; k++) {
          let ch = token[k]
          if (ch === " ") continue
          if (scrambleChance && noise((col + k) * 97 + tick * 7) > .88) {
            ch = emberChars[Math.floor(noise((col + k) * 37 + tick * 19) * emberChars.length)]
          }
          ctx.fillText(ch, (col + k + .5) * dx, y + dy * .54)
        }
      }
    }
    col += len + gap
    tokenIdx++
  }

  // 3. Subtle floating 1-cell solid pixel accents jutting near the skyline.
  for (let col2 = 0; col2 < cols; col2 += 2) {
    const id = col2 * 149 + seed * 29
    if (noise(id) < .82) continue
    const ridgeY = midY + skyline[col2] * dy
    const above = noise(id + 3) > .5
    const dist = 1 + Math.floor(noise(id + 7) * 2)
    const y = ridgeY + (above ? -dist : dist) * dy
    if (y < minY || y + dy > maxY) continue
    const inDark = darkBelow ? !above : above
    const isAmber = showAmber && noise(id + 11) > .955
    ctx.fillStyle = isAmber ? "#ffa000" : inDark ? lightColor : darkColor
    ctx.fillRect(Math.floor(col2 * dx), Math.floor(y), Math.ceil(dx) + 1, Math.ceil(dy) + 1)
    ctx.fillStyle = isAmber ? "#141414" : inDark ? lightInk : darkInk
    const ch = emberChars[Math.floor(noise(id + tick * 5) * emberChars.length)]
    ctx.fillText(ch, (col2 + .5) * dx, y + dy * .54)
  }

  ctx.globalAlpha = 1
  ctx.textAlign = "left"
  ctx.textBaseline = "alphabetic"
}

export function paintAmbientMatrix(
  ctx: CanvasRenderingContext2D,
  w: number,
  topLimit: number,
  bottomLimit: number,
  dx: number,
  dy: number,
  time: number,
  opacity: number,
) {
  if (bottomLimit <= topLimit || opacity <= .005) return
  const fontSize = Math.max(9, Math.round(dx * 1.42))
  ctx.font = monoFont(fontSize, 400)
  ctx.fillStyle = "#f0ede6"
  ctx.globalAlpha = opacity
  ctx.textBaseline = "middle"
  ctx.textAlign = "left"
  const startRow = Math.max(0, Math.floor(topLimit / dy))
  const endRow = Math.ceil(bottomLimit / dy)
  const cols = Math.ceil(w / (dx * .72)) + 8
  const repeat = Math.ceil(cols / ambientStream.length) + 2
  const wide = ambientStream.repeat(repeat)
  for (let r = startRow; r <= endRow; r++) {
    const y = (r + .5) * dy
    if (y < topLimit || y > bottomLimit) continue
    const dir = r % 3 === 0 ? -1 : 1
    const shift = Math.floor((time * (1.8 + (r % 5) * .45) * dir + noise(r * 67) * ambientStream.length) % ambientStream.length)
    const offset = ((shift % ambientStream.length) + ambientStream.length) % ambientStream.length
    ctx.fillText(wide.slice(offset, offset + cols), 0, y)
  }
  ctx.globalAlpha = 1
  ctx.textBaseline = "alphabetic"
}

// Helper for smooth eased sub-phase progress.
export function phaseProgress(value: number, start: number, end: number) {
  return smooth((value - start) / (end - start))
}
