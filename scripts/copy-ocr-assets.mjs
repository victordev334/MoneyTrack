import { cp, mkdir } from 'node:fs/promises'

const output = new URL('../dist/ocr/', import.meta.url)
await mkdir(output, { recursive: true })

const files = [
  [new URL('../node_modules/tesseract.js/dist/worker.min.js', import.meta.url), new URL('worker.min.js', output)],
  [new URL('../node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js', import.meta.url), new URL('core.js', output)],
  [new URL('../node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm', import.meta.url), new URL('core.wasm', output)],
  [new URL('../node_modules/@tesseract.js-data/spa/4.0.0/spa.traineddata.gz', import.meta.url), new URL('spa.traineddata.gz', output)],
]

await Promise.all(files.map(([source, destination]) => cp(source, destination)))

