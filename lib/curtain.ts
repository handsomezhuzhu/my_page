import {
  buildSkyline,
  curtainTokens,
  paintAmbientMatrix,
  paintSkylineDecor,
  phaseProgress,
} from "./seam"

// Full-viewport architectural ASCII ink curtain bridging the serene Pipa Xing
// poem screen and the structured Links directory.
//
// Phase 0.00 -> 0.46: Top jagged stepped skyline sweeps smoothly upward from
//                     bottom (y = h) to past top (y = 0), covering the poem.
// Phase 0.46 -> 0.54: Brief rhythmic full-dark ASCII matrix hold while the
//                     underlying scene swaps invisibly from Motto to Links.
// Phase 0.54 -> 1.00: Bottom jagged stepped skyline sweeps upward from bottom
//                     (y = h) to past top (y = 0), unveiling pinned Links.
export function paintCurtain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  bridge: number,
) {
  const ratio = ctx.canvas.width / w
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  ctx.clearRect(0, 0, w, h)
  if (bridge <= .001 || bridge >= .999) return

  const dx = w < 900 ? 6.5 : 8
  const dy = dx * 1.84
  const cols = Math.ceil(w / dx)
  const amp = w < 900 ? 3.2 : 4.6
  const margin = (amp + 8) * dy

  const rise = phaseProgress(bridge, 0, .46)
  const lift = phaseProgress(bridge, .54, 1)

  // Midline Y of the rising top ridge and the lifting bottom ridge.
  const topMidY = h + margin - rise * (h + margin * 2)
  const botMidY = h + margin - lift * (h + margin * 2)

  const topSky = buildSkyline(cols, amp, time * .25 + bridge * 2.8, 17)
  const botSky = buildSkyline(cols, amp, -time * .22 + bridge * 3.1 + 1.4, 53)

  // 1. Fill the solid dark charcoal body between topSky and botSky, one crisp column at a time.
  ctx.fillStyle = "#191919"
  let minBodyY = h
  let maxBodyY = 0
  for (let col = 0; col < cols; col++) {
    const y0 = Math.max(0, Math.floor(topMidY + topSky[col] * dy))
    const y1 = Math.min(h, Math.ceil(botMidY + botSky[col] * dy))
    if (y1 <= y0) continue
    if (y0 < minBodyY) minBodyY = y0
    if (y1 > maxBodyY) maxBodyY = y1
    ctx.fillRect(Math.floor(col * dx), y0, Math.ceil(dx) + 1, y1 - y0)
  }

  // 2. Clip to the exact stepped silhouette and paint the subtle live ambient ASCII matrix inside.
  if (maxBodyY > minBodyY + dy) {
    ctx.save()
    ctx.beginPath()
    for (let col = 0; col < cols; col++) {
      const y0 = Math.max(0, Math.floor(topMidY + topSky[col] * dy))
      const y1 = Math.min(h, Math.ceil(botMidY + botSky[col] * dy))
      if (y1 > y0) ctx.rect(Math.floor(col * dx), y0, Math.ceil(dx) + 1, y1 - y0)
    }
    ctx.clip()
    const holdBoost = 1 - Math.abs(bridge - .5) * 2
    paintAmbientMatrix(ctx, w, minBodyY, maxBodyY, dx, dy, time, .075 + Math.max(0, holdBoost) * .05)
    ctx.restore()
  }

  // 3. Decorate whichever ridge(s) are currently inside the viewport with crisp
  //    inverted token blocks and sparse drifting ASCII embers.
  if (topMidY > -margin && topMidY < h + margin) {
    paintSkylineDecor({
      ctx, w, h, dx, dy, cols,
      midY: topMidY,
      skyline: topSky,
      darkBelow: true,
      lightColor: "#f0ede6",
      darkColor: "#191919",
      lightInk: "#232323",
      darkInk: "#f0ede6",
      tokens: curtainTokens,
      time,
      seed: 17,
      emberSpanRows: 7,
      showAmber: true,
      maxY: Math.min(h, botMidY - amp * dy),
    })
  }

  if (botMidY > -margin && botMidY < h + margin) {
    paintSkylineDecor({
      ctx, w, h, dx, dy, cols,
      midY: botMidY,
      skyline: botSky,
      darkBelow: false,
      lightColor: "#f0ede6",
      darkColor: "#191919",
      lightInk: "#232323",
      darkInk: "#f0ede6",
      tokens: curtainTokens,
      time,
      seed: 53,
      emberSpanRows: 7,
      showAmber: true,
      minY: Math.max(0, topMidY + amp * dy),
    })
  }
}
