import { createWorker } from 'tesseract.js'
import * as pdfjs from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

export type ReceiptFields = { merchant: string; date: string; total: string; text: string }

export async function readReceipt(file: File, onProgress: (value: number) => void) {
  const base = import.meta.env.BASE_URL
  const worker = await createWorker('spa', 1, { workerPath: `${base}ocr/worker.min.js`, corePath: `${base}ocr/core.js`, langPath: `${base}ocr`, gzip: true, logger: (m) => { if (m.status === 'recognizing text') onProgress(Math.round(m.progress * 100)) } })
  try {
    let image: string | HTMLCanvasElement | File = file
    if (file.type === 'application/pdf') {
      const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
      const page = await doc.getPage(1)
      const viewport = page.getViewport({ scale: 2 })
      const canvas = document.createElement('canvas')
      canvas.width = viewport.width
      canvas.height = viewport.height
      await page.render({ canvas, canvasContext: canvas.getContext('2d')!, viewport }).promise
      image = canvas
    }
    const { data } = await worker.recognize(image)
    const lines = data.text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    const totalLine = lines.find((line) => /total|importe|a pagar/i.test(line)) ?? ''
    const amount = totalLine.match(/\d+[.,]\d{2}/g)?.at(-1) ?? data.text.match(/\d+[.,]\d{2}/g)?.at(-1) ?? ''
    const date = data.text.match(/\b(\d{1,2}[/-]\d{1,2}[/-](?:\d{2}|\d{4}))\b/)?.[1] ?? ''
    return { merchant: lines[0] ?? '', date, total: amount.replace(',', '.'), text: data.text } satisfies ReceiptFields
  } finally { await worker.terminate() }
}

