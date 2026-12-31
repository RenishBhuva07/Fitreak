import { PNG } from 'pngjs'
import { mkdirSync, writeFileSync } from 'node:fs'

mkdirSync('public/icons', { recursive: true })

const THEMES = [
  { suffix: '', fg: [39, 242, 190, 255], bg: [9, 13, 12, 255], fgHex: '#27f2be', bgHex: '#090D0C' },
  { suffix: '-volt', fg: [221, 247, 48, 255], bg: [9, 10, 8, 255], fgHex: '#ddf730', bgHex: '#090A08' },
]

function buildPngBuffer(width, scale, offset, fg, bg) {
  const png = new PNG({ width, height: width })
  for (let y = 0; y < width; y++) {
    for (let x = 0; x < width; x++) {
      const u = (x / width) * scale - offset
      const v = (y / width) * scale - (offset + 2)
      const a = u + v * 0.385
      const mark =
        v >= 3 &&
        v <= 29 &&
        ((a >= 12 && a < 19) ||
          (v < 10 && a >= 19 && a <= 36) ||
          (a >= 26 && a <= 35 && v >= 14 && (v <= 21 || a < 32)))
      png.data.set(mark ? fg : bg, (y * width + x) * 4)
    }
  }
  return PNG.sync.write(png)
}

function buildIcoBuffer(pngBuffer, size) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0) // Reserved
  header.writeUInt16LE(1, 2) // Type: ICO
  header.writeUInt16LE(1, 4) // Image count

  const entry = Buffer.alloc(16)
  entry.writeUInt8(size >= 256 ? 0 : size, 0)
  entry.writeUInt8(size >= 256 ? 0 : size, 1)
  entry.writeUInt8(0, 2) // Color palette
  entry.writeUInt8(0, 3) // Reserved
  entry.writeUInt16LE(1, 4) // Color planes
  entry.writeUInt16LE(32, 6) // Bits per pixel
  entry.writeUInt32LE(pngBuffer.length, 8)
  entry.writeUInt32LE(22, 12) // Offset (6 + 16)

  return Buffer.concat([header, entry, pngBuffer])
}

function buildSvgFavicon(fgHex, bgHex) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
  <rect width="48" height="48" rx="10" fill="${bgHex}" />
  <path transform="translate(6 8)" fill="${fgHex}" d="M1 29 11 3H35L32 10H17L10 29ZM15 29 21 14H30L27 21H24L21 29Z" />
</svg>
`
}

for (const { suffix, fg, bg, fgHex, bgHex } of THEMES) {
  for (const width of [180, 192, 512]) {
    writeFileSync(`public/icons/${width}${suffix}.png`, buildPngBuffer(width, 48, 6, fg, bg))
  }

  for (const width of [192, 512]) {
    // Extra safe-zone padding for maskable icon crops (central 80% safe area).
    writeFileSync(
      `public/icons/${width}-maskable${suffix}.png`,
      buildPngBuffer(width, 64, 14, fg, bg),
    )
  }

  writeFileSync(`public/icons/favicon${suffix}.svg`, buildSvgFavicon(fgHex, bgHex))
  writeFileSync(
    `public/icons/favicon${suffix}.ico`,
    buildIcoBuffer(buildPngBuffer(32, 48, 6, fg, bg), 32),
  )
}
