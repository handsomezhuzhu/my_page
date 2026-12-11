import { generateCosmos } from './generate'

self.onmessage = (event: MessageEvent<number>) => {
  const { data } = generateCosmos(event.data)
  self.postMessage(data, { transfer: [data.buffer] })
}
