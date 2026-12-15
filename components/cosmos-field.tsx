"use client"

import { useEffect, useRef } from "react"
import { generateCosmos, STRIDE } from "@/lib/cosmos/generate"
import { PARTICLE_FRAG, PARTICLE_VERT, QUAD_FRAG, QUAD_VERT } from "@/lib/cosmos/shaders"

// 所有形态复用同一组顶点。滚动进度的整数部分对应场景，余数驱动相邻形态的过渡。
const smoothstep = (t: number) => {
  const x = Math.min(1, Math.max(0, t))
  return x * x * (3 - 2 * x)
}

const INTRO_END = 4.6

export function CosmosField({ onReady }: { onReady: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: "high-performance",
    })
    if (!gl) { onReady(); return }
    let firstFrame = true

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const isMobile = window.matchMedia("(max-width: 768px), (pointer: coarse)").matches
    const cores = navigator.hardwareConcurrency || 4

    /* ---------------- 程序 ---------------- */

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error("[cosmos] shader:", gl.getShaderInfoLog(sh))
      }
      return sh
    }
    const link = (vs: string, fs: string) => {
      const prog = gl.createProgram()!
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs))
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs))
      gl.linkProgram(prog)
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.error("[cosmos] link:", gl.getProgramInfoLog(prog))
      }
      return prog
    }

    const pProg = link(PARTICLE_VERT, PARTICLE_FRAG)
    const qProg = link(QUAD_VERT, QUAD_FRAG)

    const uniforms = (prog: WebGLProgram, names: string[]) => {
      const out: Record<string, WebGLUniformLocation | null> = {}
      for (const n of names) out[n] = gl.getUniformLocation(prog, n)
      return out
    }
    const pu = uniforms(pProg, [
      "uTime", "uProg", "uIntro", "uAspect", "uViewH", "uCam", "uScale", "uTilt",
      "uMouse", "uRipple", "uOffset", "uGain",
    ])
    const qu = uniforms(qProg, [
      "uPass", "uAspect", "uCenter", "uFlash", "uShock", "uShockA", "uCore", "uStreak", "uTint",
    ])

    /* ---------------- 数据 ---------------- */

    let total = isMobile ? (cores >= 6 ? 140_000 : 90_000) : cores >= 8 ? 320_000 : 190_000
    if (reduced) total = Math.round(total * 0.5)
    let capacity = total
    let drawCount = 0
    let worker: Worker | undefined

    const pBuf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, pBuf)
    const attrs = ["aG", "aD", "aP", "aS"].map((n) => gl.getAttribLocation(pProg, n))

    const qBuf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, qBuf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const qAttr = gl.getAttribLocation(qProg, "aQ")

    /* ---------------- 视口 / 布局 ---------------- */

    let W = 1
    let H = 1
    let aspect = 1
    let scale = 1
    const stages = Array.from(document.querySelectorAll<HTMLElement>("[data-stage]"))
    let anchors: number[] = []
    let offsets: number[][] = []

    const measure = () => {
      const y = window.scrollY
      anchors = stages.map((el, i) => {
        const r = el.getBoundingClientRect()
        if (i === 0) return 0
        if (el.id === "links") return r.top + y
        return r.top + y + Math.max(0, Math.min(r.height - H, H * 0.2)) / 2
      })
    }

    const resize = () => {
      W = window.innerWidth
      H = window.innerHeight
      aspect = W / H
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      canvas.style.width = `${W}px`
      canvas.style.height = `${H}px`
      gl.viewport(0, 0, canvas.width, canvas.height)

      const portrait = aspect < 0.9
      scale = portrait ? Math.max(0.5, aspect * 1.1) : 1
      // 链接造型沿屏幕中轴构图，下方留给标题与按钮。
      offsets = stages.map(({ dataset }) => {
        switch (dataset.stage) {
          case "galaxy": return portrait ? [0.12, 0.24] : [0.36, 0.18]
          case "disc": return [0, portrait ? -0.68 : -0.85]
          case "planet": return portrait ? [0.16, 0.32] : [0.59, 0]
          case "book": return [0, H <= 720 ? 0.36 : 0.29]
          case "sheets": return [0, H <= 720 ? 0.35 : 0.30]
          default: return [0, H <= 720 ? 0.42 : 0.36]
        }
      })
      measure()
    }

    /* ---------------- 交互 ---------------- */

    const mouse = { x: 0, y: 0, s: 0, ts: 0 }
    const tilt = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, spring: false }
    // 每 3 个分量一个波纹：x, y, age；age >= 1.8 表示空闲
    // 需与 shader 中 uRipple[16] 保持一致；16 个 × 1.8s 寿命 ≈ 每秒 9 次点击仍不会丢波纹
    const RIPPLES = 16
    const RIPPLE_LIFE = 1.8
    const ripples = new Float32Array(RIPPLES * 3)
    for (let i = 0; i < RIPPLES; i++) ripples[i * 3 + 2] = 9

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      const nx = (e.clientX / W) * 2 - 1
      const ny = -((e.clientY / H) * 2 - 1)
      mouse.x = nx * aspect
      mouse.y = ny
      mouse.ts = 1
      tilt.tx = nx
      tilt.ty = ny
    }
    const onLeave = () => {
      mouse.ts = 0
      tilt.tx = 0
      tilt.ty = 0
    }
    const onDown = (e: PointerEvent) => {
      if (reduced || e.pointerType !== "mouse") return
      // 只占用已结束的空闲槽，绝不打断仍在扩散的波纹
      let slot = -1
      for (let i = 0; i < RIPPLES; i++) {
        if (ripples[i * 3 + 2] >= RIPPLE_LIFE) {
          slot = i
          break
        }
      }
      if (slot < 0) return
      ripples[slot * 3] = ((e.clientX / W) * 2 - 1) * aspect
      ripples[slot * 3 + 1] = -((e.clientY / H) * 2 - 1)
      ripples[slot * 3 + 2] = 0
    }

    // 触屏：横向拖动 = 旋转晃动（松手后弹性回摆），纵向保持原生滚动，不触发驱散
    const touch = { x0: 0, y0: 0, axis: 0 as 0 | 1 | 2, active: false }
    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0]
      if (!t || e.touches.length > 1) return
      touch.x0 = t.clientX
      touch.y0 = t.clientY
      touch.axis = 0
      touch.active = true
      tilt.spring = false
    }
    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0]
      if (!touch.active || !t || reduced) return
      const dx = t.clientX - touch.x0
      const dy = t.clientY - touch.y0
      if (touch.axis === 0 && Math.hypot(dx, dy) > 10) touch.axis = Math.abs(dx) > Math.abs(dy) * 1.2 ? 1 : 2
      if (touch.axis !== 1) return
      const k = Math.max(-1.4, Math.min(1.4, (dx / W) * 2.6))
      tilt.tx = k
      tilt.ty = Math.max(-0.5, Math.min(0.5, (-dy / H) * 1.2))
    }
    const onTouchEnd = () => {
      if (!touch.active) return
      touch.active = false
      tilt.tx = 0
      tilt.ty = 0
      tilt.spring = true
    }

    /* ---------------- 主循环 ---------------- */

    let start = performance.now()
    let last = start
    let time = 0
    let prog = -1
    let previousTarget = -1
    let raf = 0
    let frameEma = 16
    let frames = 0
    let lost = false

    const scrollProgress = () => {
      const y = window.scrollY
      for (let i = 1; i < anchors.length; i++) {
        if (y < anchors[i]) {
          return i - 1 + Math.max(0, y - anchors[i - 1]) / Math.max(1, anchors[i] - anchors[i - 1])
        }
      }
      return anchors.length - 1
    }

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (lost) return
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      time += dt * (reduced ? 0.35 : 1)

      const target = scrollProgress()
      // 锚点直达或历史记录恢复时，画面与滚动位置同帧到位，不补播跳过的形态。
      const jumped = Math.abs(target - previousTarget) > 0.8
      previousTarget = target
      prog = prog < 0 || reduced || jumped ? target : prog + (target - prog) * Math.min(1, dt * 4.5)
      // 直接打开深层锚点时，开场星尘不再遮住链接造型。
      const intro = reduced ? 99 : (now - start) / 1000 + INTRO_END * smoothstep(prog)

      mouse.s += (mouse.ts - mouse.s) * Math.min(1, dt * 3)
      if (tilt.spring) {
        // 欠阻尼弹簧：松手后来回晃几下再归位
        tilt.vx += ((tilt.tx - tilt.x) * 38 - tilt.vx * 4.2) * dt
        tilt.vy += ((tilt.ty - tilt.y) * 38 - tilt.vy * 4.2) * dt
        tilt.x += tilt.vx * dt
        tilt.y += tilt.vy * dt
      } else {
        const px = tilt.x
        const py = tilt.y
        const rate = touch.active ? 7 : 1.8
        tilt.x += (tilt.tx - tilt.x) * Math.min(1, dt * rate)
        tilt.y += (tilt.ty - tilt.y) * Math.min(1, dt * rate)
        tilt.vx = dt > 0 ? (tilt.x - px) / dt : 0
        tilt.vy = dt > 0 ? (tilt.y - py) / dt : 0
      }
      for (let i = 0; i < RIPPLES; i++) ripples[i * 3 + 2] += dt

      // 开场时间线：柔光核心慢慢亮起又褪去，镜头平缓后拉
      let cam = 3.4
      let core = 0
      const flash = 0
      const shock = 0
      const shockA = 0
      const streak = 0
      const shake = 0
      if (intro < INTRO_END) {
        const gather = smoothstep((intro - 1.4) / 2.2)
        core = 0.26 * gather * (1 - smoothstep((intro - 3.6) / 1.0))
        cam = 4.1 + (3.4 - 4.1) * smoothstep(intro / INTRO_END)
      }

      const stage = Math.min(Math.floor(prog), offsets.length - 2)
      const blend = stage === 0 ? smoothstep((prog - 0.06) / 0.92) : smoothstep((prog - stage - 0.18) / 0.76)
      const from = offsets[stage]
      const to = offsets[stage + 1]
      const cx = from[0] + (to[0] - from[0]) * blend
      const cy = from[1] + (to[1] - from[1]) * blend
      const warm = smoothstep(1 - Math.abs(prog - 1)) * 0.65 + smoothstep(1 - Math.abs(prog - 3))

      gl.disable(gl.DEPTH_TEST)

      /* 背景 */
      gl.disable(gl.BLEND)
      gl.useProgram(qProg)
      gl.bindBuffer(gl.ARRAY_BUFFER, qBuf)
      for (const a of attrs) if (a >= 0) gl.disableVertexAttribArray(a)
      gl.enableVertexAttribArray(qAttr)
      gl.vertexAttribPointer(qAttr, 2, gl.FLOAT, false, 0, 0)
      gl.uniform1f(qu.uAspect, aspect)
      gl.uniform2f(qu.uCenter, cx, cy)
      gl.uniform3f(qu.uTint, 0.018 + 0.05 * warm, 0.03 + 0.008 * warm, 0.07 - 0.045 * warm)
      gl.uniform1f(qu.uPass, 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

      /* 粒子（加色混合） */
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE)
      gl.disableVertexAttribArray(qAttr)
      gl.useProgram(pProg)
      gl.bindBuffer(gl.ARRAY_BUFFER, pBuf)
      attrs.forEach((a, i) => {
        if (a < 0) return
        gl.enableVertexAttribArray(a)
        gl.vertexAttribPointer(a, 4, gl.FLOAT, false, STRIDE * 4, i * 16)
      })
      gl.uniform1f(pu.uTime, time)
      gl.uniform1f(pu.uProg, prog)
      gl.uniform1f(pu.uIntro, intro)
      gl.uniform1f(pu.uAspect, aspect)
      gl.uniform1f(pu.uViewH, canvas.height)
      gl.uniform1f(pu.uCam, cam)
      gl.uniform1f(pu.uScale, scale)
      gl.uniform2f(pu.uTilt, tilt.x + shake, tilt.y + shake * 0.6)
      gl.uniform3f(pu.uMouse, mouse.x, mouse.y, mouse.s)
      gl.uniform3fv(pu.uRipple, ripples)
      gl.uniform2f(pu.uOffset, cx, cy)
      // 粒子总数变化时保持整体亮度一致
      gl.uniform1f(pu.uGain, 0.78 * Math.sqrt(220_000 / drawCount) * (isMobile ? 1.15 : 1))
      gl.drawArrays(gl.POINTS, 0, drawCount)
      if (firstFrame) { firstFrame = false; onReady() }

      /* 开场叠加层 */
      if (core + flash + shockA + streak > 0.002) {
        for (const a of attrs) if (a >= 0) gl.disableVertexAttribArray(a)
        gl.useProgram(qProg)
        gl.bindBuffer(gl.ARRAY_BUFFER, qBuf)
        gl.enableVertexAttribArray(qAttr)
        gl.vertexAttribPointer(qAttr, 2, gl.FLOAT, false, 0, 0)
        gl.uniform1f(qu.uPass, 1)
        gl.uniform1f(qu.uFlash, flash)
        gl.uniform1f(qu.uShock, shock)
        gl.uniform1f(qu.uShockA, shockA)
        gl.uniform1f(qu.uCore, core)
        gl.uniform1f(qu.uStreak, streak)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }

      // 自适应降级：持续掉帧时按比例削减绘制数量（数据已均匀乱序，截断即抽样）
      if (now - start < 5000) {
        frameEma += (dt * 1000 - frameEma) * 0.1
        if (now - start > 750 && frameEma < 21) drawCount = Math.min(capacity, drawCount + Math.ceil(capacity * dt * 0.35))
      } else {
        frameEma += (dt * 1000 - frameEma) * 0.05
        if (++frames >= 90) {
          frames = 0
          if (frameEma > 26 && drawCount > 40_000) drawCount = Math.round(drawCount * 0.78)
        }
      }
    }

    const onLost = (e: Event) => {
      e.preventDefault()
      lost = true
    }

    resize()
    // 字体与 Reveal 布局稳定后再测一次锚点
    const remeasure = window.setTimeout(measure, 600)
    window.addEventListener("resize", resize)
    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("pointerdown", onDown, { passive: true })
    window.addEventListener("touchstart", onTouchStart, { passive: true })
    window.addEventListener("touchmove", onTouchMove, { passive: true })
    window.addEventListener("touchend", onTouchEnd, { passive: true })
    window.addEventListener("touchcancel", onTouchEnd, { passive: true })
    document.documentElement.addEventListener("mouseleave", onLeave)
    canvas.addEventListener("webglcontextlost", onLost)
    const begin = (data: Float32Array) => {
      capacity = data.length / STRIDE
      drawCount = Math.min(capacity, isMobile ? 30_000 : 64_000)
      gl.bindBuffer(gl.ARRAY_BUFFER, pBuf)
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
      start = last = performance.now()
      raf = requestAnimationFrame(frame)
    }
    let fallback = 0
    const useSmallField = () => {
      worker?.terminate()
      fallback = window.setTimeout(() => begin(generateCosmos(12_000).data), 0)
    }
    try {
      worker = new Worker(new URL('../lib/cosmos/field.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = (event: MessageEvent<Float32Array>) => {
        worker?.terminate()
        begin(event.data)
      }
      worker.onerror = useSmallField
      worker.postMessage(total)
    } catch { useSmallField() }

    return () => {
      worker?.terminate()
      window.clearTimeout(fallback)
      cancelAnimationFrame(raf)
      window.clearTimeout(remeasure)
      window.removeEventListener("resize", resize)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerdown", onDown)
      window.removeEventListener("touchstart", onTouchStart)
      window.removeEventListener("touchmove", onTouchMove)
      window.removeEventListener("touchend", onTouchEnd)
      window.removeEventListener("touchcancel", onTouchEnd)
      document.documentElement.removeEventListener("mouseleave", onLeave)
      canvas.removeEventListener("webglcontextlost", onLost)
      gl.deleteBuffer(pBuf)
      gl.deleteBuffer(qBuf)
      gl.deleteProgram(pProg)
      gl.deleteProgram(qProg)
    }
  }, [onReady])

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-background" />
}
