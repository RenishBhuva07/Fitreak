import { copyFileSync, mkdirSync } from 'node:fs'
mkdirSync('public/ocr', { recursive: true })
for (const file of [
  'tesseract.js/dist/worker.min.js',
  'tesseract.js-core/tesseract-core-lstm.wasm.js',
  '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
  'tesseract.js/dist/worker.min.js.LICENSE.txt',
  'tesseract.js-core/LICENSE',
])
  copyFileSync('node_modules/' + file, 'public/ocr/' + file.split('/').pop())
