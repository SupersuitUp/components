// PNG decoding for the depth check's own Playwright helpers and tests. Kept apart from measure.ts and
// check.ts so an app can vendor those two without a PNG decoder.
import { PNG } from 'pngjs'
import type { Img } from './measure.ts'

export function decodePng(buf: Uint8Array): Img {
  const png = PNG.sync.read(Buffer.from(buf))
  return { width: png.width, height: png.height, data: png.data }
}

export function encodePng(img: Img): Buffer {
  const png = new PNG({ width: img.width, height: img.height })
  png.data.set(img.data)
  return PNG.sync.write(png)
}
