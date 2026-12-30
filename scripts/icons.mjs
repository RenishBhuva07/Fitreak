import { PNG } from 'pngjs'
import { mkdirSync, writeFileSync } from 'node:fs'
mkdirSync('public/icons', { recursive: true })
for (const width of [180, 192, 512]) {
  const png = new PNG({ width, height: width })
  for (let y = 0; y < width; y++)
    for (let x = 0; x < width; x++) {
      const u = (x / width) * 48 - 6,
        v = (y / width) * 48 - 8,
        a = u + v * 0.385
      const mark =
        v >= 3 &&
        v <= 29 &&
        ((a >= 12 && a < 19) ||
          (v < 10 && a >= 19 && a <= 36) ||
          (a >= 26 && a <= 35 && v >= 14 && (v <= 21 || a < 32)))
      png.data.set(mark ? [112, 245, 188, 255] : [9, 13, 12, 255], (y * width + x) * 4)
    }
  writeFileSync('public/icons/' + width + '.png', PNG.sync.write(png))
}
