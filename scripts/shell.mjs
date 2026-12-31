const out = process.argv[2] || 'dist'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const files = [
  '/index.html',
  '/manifest.webmanifest',
  '/manifest-volt.webmanifest',
  ...readdirSync(out + '/assets')
    .filter((x) => /\.(js|css|woff2)$/.test(x))
    .map((x) => '/assets/' + x),
  ...readdirSync(out + '/icons').map((x) => '/icons/' + x),
]
const hash = createHash('sha256')
for (const file of files) hash.update(readFileSync(out + file))
const worker = readFileSync('scripts/worker.js', 'utf8')
writeFileSync(
  out + '/sw.js',
  `const shell=${JSON.stringify(files)},version="fitreak-${hash.update(worker).digest('hex').slice(0, 16)}";\n` +
    worker,
)
