import { clamp, noise, smooth } from "./ascii"

type Point = { x: number; y: number }
type Pulse = Point & { born: number }

// The field lives on a monospaced grid. Every glyph has a home cell. Motion
// pulls it away from that cell, never from its previous rendered position.
export class GlyphFlow {
  private readonly dx: Float32Array
  private readonly dy: Float32Array
  private readonly seed: Float32Array
  private lastPoint: Point | null = null
  private pulses: Pulse[] = []
  private lastTime = 0
  private activeUntil = 0

  constructor(length: number) {
    this.dx = new Float32Array(length)
    this.dy = new Float32Array(length)
    this.seed = Float32Array.from({ length }, (_, i) => noise(i * 143 + 17))
  }

  burst(x: number, y: number, born: number) {
    if (this.pulses.length >= 4) this.pulses.shift()
    this.pulses.push({ x, y, born })
  }

  // Supplying an entire segment avoids holes in the trail when the mouse
  // moves farther in a frame than the radius of the clearing.
  step(w: number, h: number, time: number, pointer: Point | null) {
    const dt = Math.min(.07, Math.max(.001, time - this.lastTime))
    if (!time || time - this.lastTime > .45) {
      this.dx.fill(0)
      this.dy.fill(0)
      this.lastPoint = null
    }
    this.lastTime = time
    if (!time) this.pulses.length = 0
    this.pulses = this.pulses.filter(p => time - p.born < 1.48)
    if (pointer) this.activeUntil = time + 1.1
    const prev = this.lastPoint ?? pointer
    this.lastPoint = pointer
    const ax = prev?.x ?? 0, ay = prev?.y ?? 0
    const vx = (pointer?.x ?? ax) - ax, vy = (pointer?.y ?? ay) - ay
    const vv = vx * vx + vy * vy
    const hoverRadius = clamp(Math.min(w, h) / 900) * 187 + 14
    const speed = Math.max(650, Math.min(1650, Math.hypot(w, h) * .93))
    const push = 1 - Math.exp(-dt * 14)
    const relax = 1 - Math.exp(-dt * 6.6)
    const moving = !!pointer || time < this.activeUntil
    const waves = this.pulses.map(p => {
      const age = Math.max(0, time - p.born)
      return {
        ...p, radius: age * speed, width: speed * (.125 + .115 * age),
        scatter: smooth(age / .085) * (1 - smooth((age - .15) / .28)),
        power: smooth(age / .09) * (1 - smooth((age - .36) / 1.09)),
      }
    })
    if (!moving && !waves.length) return null

    // Shared result avoids an allocation for every glyph in every frame.
    const result = { dx: 0, dy: 0, hover: 0, burst: 0 }
    return (id: number, x: number, y: number) => {
      const seed = this.seed[id]
      let dx = 0, dy = 0
      if (moving) {
        let px = 0, py = 0
        if (pointer) {
          const t = vv > 0 ? clamp(((x - ax) * vx + (y - ay) * vy) / vv) : 1
          const rx = x - ax - vx * t, ry = y - ay - vy * t
          const d2 = rx * rx + ry * ry
          if (d2 < hoverRadius ** 2 * 2.25) {
            const d = Math.sqrt(d2) || .01
            const spread = Math.max(0, hoverRadius * (.86 + seed * .60) - d)
            const side = (seed - .5) * spread * .42
            px = (rx * spread - ry * side) / d
            py = (ry * spread + rx * side) / d
          }
        }
        const rate = px || py ? push : relax
        dx = this.dx[id] += (px - this.dx[id]) * rate
        dy = this.dy[id] += (py - this.dy[id]) * rate
      }
      result.hover = clamp((Math.abs(dx) + Math.abs(dy)) / hoverRadius * 2)
      result.burst = 0
      for (let n = 0; n < waves.length; n++) {
        const pulse = waves[n]
        const rx = x - pulse.x, ry = y - pulse.y
        const r = Math.sqrt(rx * rx + ry * ry) || 1
        // Some letters break out of the rim and flash back through the
        // clearing as the main wave rolls outwards.
        if (pulse.scatter && r < hoverRadius && seed > .66) {
          const spark = pulse.scatter * (.64 + .36 * noise(id * 311))
          dx *= 1 - spark
          dy *= 1 - spark
          result.hover *= 1 - spark
          result.burst = Math.max(result.burst, spark)
        }
        const delta = (pulse.radius - r) / pulse.width
        if (delta < -.48 || delta > 1.65) continue
        const force = smooth(delta + .48) * smooth(1.65 - delta) * pulse.power
        const advance = force * hoverRadius * (.08 + .98 * seed)
          * (r < hoverRadius && seed > .66 ? 1 - pulse.scatter : 1)
        const lateral = force * hoverRadius * (noise(id * 337) - .5) * .68
        dx += (rx * advance - ry * lateral) / r
        dy += (ry * advance + rx * lateral) / r
        result.burst = Math.max(result.burst, force)
      }
      result.dx = dx
      result.dy = dy
      return result
    }
  }
}
