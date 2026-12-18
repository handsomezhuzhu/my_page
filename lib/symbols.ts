// A 100-unit drawing space maps to the character grid. Lighter surfaces
// make the type brighter. These masks never appear as solid shapes.
type Point = [number, number]
type Paint = string | CanvasGradient
type Pen = CanvasRenderingContext2D

function gray(level: number) {
  const value = Math.round(level)
  return `rgb(${value},${value},${value})`
}

function shade(ctx: Pen, from: Point, to: Point, ...colors: string[]) {
  const gradient = ctx.createLinearGradient(...from, ...to)
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color))
  return gradient
}

function path(ctx: Pen, d: string, fill?: Paint, width = 1.5, stroke: Paint = "#fff") {
  const p = new Path2D(d)
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill(p)
  }
  if (width) {
    ctx.lineWidth = width
    ctx.strokeStyle = stroke
    ctx.stroke(p)
  }
}

function face(ctx: Pen, points: Point[], fill: Paint, width = .85) {
  ctx.beginPath()
  for (const p of points) ctx.lineTo(...p)
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.lineWidth = width
  ctx.strokeStyle = "#eee"
  ctx.stroke()
}

function cube(ctx: Pen, time: number) {
  const yaw = time * .24 + .73, tilt = .49 + .13 * Math.sin(time * .51)
  const c = Math.cos(yaw), s = Math.sin(yaw)
  const ct = Math.cos(tilt), st = Math.sin(tilt)
  const project = (x: number, y: number, z: number): Point =>
    [50 + x * c - z * s, 50 + y * ct + (x * s + z * c) * st]
  const units = []
  for (let i = 0; i < 27; i++) {
    const a = i % 3 - 1, b = Math.floor(i / 3) % 3 - 1, d = Math.floor(i / 9) - 1
    const beat = .5 + .5 * Math.cos(a + b * 1.5 + d - time * 1.6)
    const spacing = 19.2 + 1.4 * Math.sin(time * 1.15) + beat
    const x = a * spacing, y = b * spacing, z = d * spacing
    units.push({ x, y, z, beat, depth: (x * s + z * c) * ct - y * st })
  }
  // Painter's order keeps the far rows behind the lit foreground blocks.
  units.sort((a, b) => a.depth - b.depth)
  for (const { x, y, z, beat } of units) {
    const r = 7.85
    const nearX = x + Math.sign(s) * r, farX = x - Math.sign(s) * r
    const nearZ = z + Math.sign(c) * r, farZ = z - Math.sign(c) * r
    const top = project(nearX, y - r, nearZ), bottom = project(nearX, y + r, nearZ)
    const left = project(farX, y - r, nearZ), right = project(nearX, y - r, farZ)
    const back = project(farX, y - r, farZ)
    face(ctx, [top, left, back, right], shade(ctx, back, top, gray(158 + beat * 97), "#777"))
    face(ctx, [top, left, project(farX, y + r, nearZ), bottom],
      shade(ctx, left, bottom, gray(92 + 85 * Math.abs(c) + beat * 40), "#252525"))
    face(ctx, [top, right, project(nearX, y + r, farZ), bottom],
      shade(ctx, top, bottom, gray(45 + beat * 72), "#101010"))
  }
}

function book(ctx: Pen, time: number) {
  const turn = (time * .21) % 1
  const phase = Math.PI * turn
  const flutter = 2 * Math.sin(time * 1.5)
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.translate(50, 0)
    ctx.scale(side, 1)
    path(ctx, "M0 87 Q17 78 45 82 L44 33 Q20 25 0 35Z", "#393939", 2)
    for (let layer = 2; layer >= 0; layer--) {
      const rise = layer * 2.7
      const outer = 23 + rise + side * flutter
      const peak = 9 + rise * 2 - side * flutter
      const fill = shade(ctx, [0, 0], [42, 0], "#242424", "#777", side > 0 ? "#ddd" : "#aaa", "#454545")
      path(ctx, `M0 ${28 + rise} Q18 ${peak} 40 ${outer} L42 ${outer + 53} Q18 ${peak + 52} 0 ${80 + rise}Z`, fill, 1.35)
    }
    for (let j = 0; j < 5; j++) {
      const y = 33 + j * 7.2
      path(ctx, `M6 ${y} q13 -8 ${j === 4 ? 17 : 28} -4`, undefined, 1.7, "#333")
    }
    ctx.restore()
  }
  const edge = 50 + Math.cos(phase) * 40
  const peak = 21 - Math.sin(phase) * 18
  const bend = 50 + Math.cos(phase) * 16 + Math.sin(phase) * 6
  ctx.globalAlpha = Math.min(1, Math.sin(phase) * 2.4)
  path(ctx, `M50 28 Q${bend} 9 ${edge} ${peak} l0 53 Q${bend} 62 50 80Z`,
    shade(ctx, [50, 20], [edge, 20], "#444", "#aaa", "#eee"), 1.3)
}

function podium(ctx: Pen, t: number) {
  for (const [i, rank] of [49, 32, 59].entries()) {
    const x = 5 + i * 30
    const y = rank + 3.2 * Math.sin(t * 1.6 - i)
    const edge = x + 23
    face(ctx, [[x,y], [edge,y], [edge,88], [x,88]], shade(ctx, [x,y], [x,88], i === 1 ? "#ccc" : "#999", "#444", "#222"))
    face(ctx, [[x,y], [x+6,y-5], [edge+6,y-5], [edge,y]], "#eee")
    face(ctx, [[edge,y], [edge+6,y-5], [edge+6,83], [edge,88]], shade(ctx, [x,y], [x,88], "#666", "#222"))
    const scan = y + (88 - y) * ((t * .37 + i / 3) % 1)
    path(ctx, `M${x} ${scan}h23`, undefined, 1.45, "#bbb")
  }
  const mid = 14 + 2 * Math.sin(t * 1.6 - 1)
  const axis = 50 + Math.sin(t * 2.2) * 7.5
  face(ctx, [[50, mid-10],[41,mid],[axis,mid]], "#bbb")
  face(ctx, [[50, mid-10],[59,mid],[axis,mid]], "#fff")
  face(ctx, [[50,mid+10],[41,mid],[axis,mid]], "#333")
  face(ctx, [[50,mid+10],[59,mid],[axis,mid]], "#999")
}

function terminal(ctx: Pen, t: number) {
  const tilt = .07 * Math.sin(t * .78)
  ctx.transform(1, tilt, -tilt, 1, tilt * 50, -tilt * 50)
  path(ctx, "M17 22H88Q96 22 96 30V80Q96 87 88 87H17Q9 87 9 80V30Q9 22 17 22Z", "#555")
  path(ctx, "M12 16H84Q92 16 92 24V73Q92 81 84 81H12Q4 81 4 73V24Q4 16 12 16Z",
    shade(ctx, [10,27], [68,83], "#454545", "#111", "#272727"), 2.4)
  path(ctx, "M12 16H84Q92 16 92 24V33H4V24Q4 16 12 16Z",
    shade(ctx, [5,20], [95,33], "#aaa", "#444", "#777"))
  path(ctx, "M13 25h1 M21 25h1 M29 25h1", undefined, 4.1)
  path(ctx, "M22 44L36 55 22 67", undefined, 4.8)
  const count = Math.min(3, Math.floor(t * 2.2) % 6)
  for (let i = 0; i < count; i++) path(ctx, `M${43 + i * 9} 55h4`, undefined, 2.8, "#bbb")
  if (Math.sin(t * 5) > -.6) path(ctx, `M${43 + count * 9} 66h10`, undefined, 3.7)
}

function pulse(ctx: Pen, t: number) {
  const lead = (t * 25) % 110 - 5
  const wave = "M2 51H16L22 43 28 56 37 51 45 17 54 86 64 32 70 55 77 48 82 51H98"
  for (let i = 6; i >= 0; i--) {
    ctx.save()
    ctx.translate(0, (1 - Math.cos(i * .3)) * 12)
    const light = shade(ctx, [lead-35,0], [lead+28,0], "#666", "#ccc", "#fff", "#aaa")
    ctx.globalAlpha = i === 0 ? 1 : .24 * (7 - i) / 6
    path(ctx, wave, undefined, i ? 1.5 : 3.9, light)
    ctx.restore()
  }
  const glow = shade(ctx, [lead - 8, 0], [lead + 8, 0], "#fff0", "#fffa", "#fff0")
  ctx.fillStyle = glow
  ctx.fillRect(lead - 8, 15, 16, 72)
}

function sheets(ctx: Pen, t: number) {
  for (let i = -1; i <= 1; i++) {
    ctx.save()
    ctx.translate(50 + i * 11, 51 + Math.sin(t * 1.5 + i * 1.6) * 3)
    ctx.rotate(i * (.19 + .09 * Math.sin(t * .9)))
    path(ctx, "M-25 -35H8L25 -18V35H-25Z",
      shade(ctx, [-18,-35], [22,35], i === 1 ? "#aaa" : "#666", "#444", "#222"), 1.7)
    path(ctx, "M8 -35L25 -18H8Z", "#aaa")
    for (let j = 0; j < 5; j++) {
      const length = 27 + 6 * Math.cos(j * 2.2)
      path(ctx, `M-16 ${j * 8 - 9}h${length}`, undefined, 2, j === Math.floor(t * 2) % 5 ? "#fff" : "#999")
    }
    ctx.restore()
  }
}

function envelope(ctx: Pen, t: number) {
  const lift = Math.cos(t * 1.26) * 9
  path(ctx, "M7 40L50 10 93 40V85H7Z", shade(ctx, [50,10], [50,65], "#888", "#222", "#555"))
  ctx.save()
  ctx.translate(0, lift)
  path(ctx, "M18 17H82V72H18Z", shade(ctx, [18,10], [82,70], "#ddd", "#999", "#333"))
  path(ctx, "M29 27H58 M29 35H71 M29 43H65 M29 51H53", undefined, 2.3, "#343434")
  ctx.restore()
  path(ctx, "M7 40L50 66 93 40V85H7Z", shade(ctx, [7,52], [93,85], "#999", "#333", "#777"), 2.2)
  path(ctx, "M7 85L40 59 50 66 60 59 93 85Z", shade(ctx, [50,57], [50,87], "#aaa", "#444"))
}

const symbols: Record<string, (ctx: Pen, time: number) => void> = {
  cube, book, podium, terminal, pulse, sheets, envelope,
}

export function drawSymbol(ctx: Pen, shape: string, t: number) {
  ctx.save()
  ctx.lineJoin = "round"
  ctx.lineCap = "round"
  ctx.beginPath()
  ctx.rect(0, 0, 100, 100)
  ctx.clip()
  symbols[shape]?.(ctx, t)
  ctx.restore()
}
