// Import only selectable text. The original PDF never leaves the laptop.
export async function readFile(file) {
  if (file.size > 12000000) throw Error('Choose a file under 12 MB.')
  if (file.name.toLowerCase().endsWith('.txt')) return file.text()
  const pdf = await import('/pdf.min.mjs')
  pdf.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
  const task = pdf.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    isEvalSupported: false,
    disableFontFace: true,
  })
  try {
    const doc = await task.promise
    const parts = []
    for (let k = 1; k <= Math.min(doc.numPages, 30); k++) {
      const page = await doc.getPage(k)
      const { items } = await page.getTextContent()
      let line = ''
      for (const item of items) {
        if (!item.str) continue
        line += (line ? ' ' : '') + item.str
        if (item.hasEOL && line.length > 220 && /[.!?]$/.test(line.trim())) {
          parts.push(line)
          line = ''
        }
      }
      if (line.trim()) parts.push(line)
      if (parts.join('\n').length > 40000) break
    }
    if (!parts.length) throw Error('No selectable text found. Paste the passage instead.')
    return parts.join('\n')
  } finally {
    await task.destroy()
  }
}
