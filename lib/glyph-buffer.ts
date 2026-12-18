// For upright letters, store only pixels touched by the type. The grid can
// upload a single frame instead of thousands of individual drawImage calls.
export function glyphBuffer(width: number, height: number, tone: number) {
  const frame = new ImageData(width, height)
  const pixels = new Uint32Array(frame.data.buffer)
  const clear = new Uint32Array(new Uint8Array([tone, tone, tone, 0]).buffer)[0]

  function typeface(source: HTMLCanvasElement, size = source.height) {
    let sheet = source
    if (size !== source.height) {
      sheet = document.createElement("canvas")
      sheet.width = size * 95
      sheet.height = size
      const pen = sheet.getContext("2d", { willReadFrequently: true })!
      pen.imageSmoothingQuality = "high"
      pen.drawImage(source, 0, 0, sheet.width, size)
    }
    const ink = sheet.getContext("2d")!.getImageData(0, 0, sheet.width, size).data
    const sprites = Array.from({ length: 95 }, (_, code) => {
      const offsets = [], coverage = []
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const a = ink[(y * sheet.width + code * size + x) * 4 + 3]
          if (!a) continue
          offsets.push((y * width + x) * 4)
          coverage.push(a)
        }
      }
      return { offsets: Int32Array.from(offsets), coverage: Uint8Array.from(coverage) }
    })

    return (code: number, origin: number, opacity: number, accent = false) => {
      const { offsets, coverage } = sprites[code]
      const data = frame.data
      const base = origin * 4
      if (!accent) {
        for (let k = 0; k < offsets.length; k++) {
          const a = base + offsets[k] + 3
          data[a] += opacity * coverage[k] * (1 - data[a] / 255)
        }
      } else {
        // Subtle warm-amber (#ffa000) highlight tint for active transition wave glints.
        for (let k = 0; k < offsets.length; k++) {
          const p = base + offsets[k]
          data[p] = 255
          data[p + 1] = 160
          data[p + 2] = 0
          const a = p + 3
          data[a] += opacity * coverage[k] * (1 - data[a] / 255)
        }
      }
    }
  }
  return { frame, typeface, reset: () => pixels.fill(clear) }
}
