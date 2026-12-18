// The low-resolution mask stores one brightness value per character cell.
// Coordinates are in a 100 × 100 square, independent of text aspect ratio.
export function drawSymbol(ctx: CanvasRenderingContext2D, shape: string, t: number) {
  ctx.lineJoin = "round"
  ctx.lineCap = "round"
  ctx.strokeStyle = "white"
  ctx.lineWidth = 2.6
  const lift = Math.sin(t * 1.6) * 3

  function path(d: string, fill = "") {
    const p = new Path2D(d)
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill(p)
    }
    ctx.stroke(p)
  }
  switch (shape) {
    case "cube": {
      const a = t * .26 + .72
      const project = (x: number, y: number, z: number) => [
        50 + x * Math.cos(a) - z * Math.sin(a),
        50 + y * .89 + (z * Math.cos(a) + x * Math.sin(a)) * .46,
      ].join(",")
      const d = 27 + lift * .48
      for (const y of [-d, d]) {
        path(`M${project(-d,y,-d)} L${project(d,y,-d)} ${project(d,y,d)} ${project(-d,y,d)}Z`, "#232323")
        for (const x of [-d, d]) path(`M${project(x,-d,y)} L${project(x,d,y)}`)
      }
      break
    }
    case "book":
      for (const side of [-1, 1]) {
        ctx.save()
        ctx.translate(50, 0)
        ctx.scale(side, 1)
        path("M0 81 Q16 70 42 75 V26 Q20 21 0 33 Z", "#303030")
        ctx.translate(0, 79)
        ctx.rotate(-.19 + side * lift * .023)
        path("M0 0 Q16 -11 37 -7 V-59 Q17 -65 0 -51 Z", "#484848")
        ctx.lineWidth = 1.6
        for (let y = -40; y < -10; y += 9) path(`M8 ${y} q9 -5 21 -3`)
        ctx.restore()
      }
      break
    case "podium":
      for (const [i, y] of [49, 32, 59].entries()) {
        const x = i * 27 + 12
        path(`M${x} 83 V${y + lift * (i - 1)} h22 V83 Z`, i === 1 ? "#888" : "#444")
      }
      path(`M50 ${5 + lift} l8 10 -8 10 -8 -10Z`, "#aaa")
      break
    case "terminal":
      path("M14 18 H86 Q92 18 92 24 V76 Q92 82 86 82 H14 Q8 82 8 76 V24 Q8 18 14 18Z M8 34H92", "#242424")
      path("M25 47 l12 10 -12 10 M18 26h1 M26 26h1 M34 26h1")
      if (lift >= -1) path("M45 67h18")
      break
    case "pulse":
      path("M2 51 H24 L32 33 42 79 56 14 65 64 74 51 H98")
      ctx.fillStyle = "white"
      ctx.fillRect(3 + (t * 32) % 92, 46, 2, 10)
      break
    case "sheets":
      for (let i = 1; i >= -1; i--) {
        ctx.save()
        ctx.translate(i * (8 + lift), i * 6)
        path("M25 16 H58 L75 33 V84 H25 Z M58 16 V33 H75", "#323232")
        path("M35 46H65 M35 56H65 M35 66H54")
        ctx.restore()
      }
      break
    case "envelope":
      path("M10 40 L50 10 90 40 V84 H10 Z", "#333")
      path(`M20 55 V${17 + lift} H80 V55 Z`, "#666")
      path(`M33 ${29 + lift} h34 M33 ${38 + lift} h22`)
      path("M10 40 L50 64 90 40 V84 H10Z M10 84L39 58 M90 84L61 58", "#414141")
  }
}
