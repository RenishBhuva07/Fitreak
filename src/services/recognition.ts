export function parse(text: string) {
  const s = text.toLowerCase().replace(/(\d),(\d)/g, '$1.$2')
  const get = (label: string, unit: string) => {
    const values = Array.from(
      s
        .replace(/\d+(?::\d+)+/g, ' ')
        .matchAll(
          new RegExp(
            '(?:\\b(?:' +
              label +
              ')\\b[ :=\\t]*(\\d+(?:\\.\\d+)?)|(\\d+(?:\\.\\d+)?)\\s*(?:' +
              unit +
              ')\\b)',
            'g',
          ),
        ),
      (m) => Number(m[1] ?? m[2]),
    )
    return values.length === 1 ? values[0] : undefined
  }
  const time = s.match(/\b(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)\b/)
  const minutes = time
    ? Math.round((Number(time[1] || 0) * 60 + Number(time[2]) + Number(time[3]) / 60) * 100) / 100
    : get('time|duration', 'min(?:utes)?')
  return {
    minutes,
    kcal: get('calories|kcal|cal', 'kcal|calories|cal'),
    distance: /\b(mi|miles|mph)\b/.test(s) ? undefined : get('distance|dist', 'km(?!/)'),
    speed: /mph/.test(s) ? undefined : get('speed', 'km/h|kph'),
    incline: get('incline', 'percent'),
    candidates: s
      .match(/\d+(?:[.:]\d+)*/g)
      ?.slice(0, 20)
      .join(' · '),
  }
}
export async function recognize(file: File, signal: AbortSignal) {
  const { createWorker } = await import('tesseract.js')
  const base = location.origin + '/ocr/'
  const worker = await createWorker('eng', 1, {
    workerPath: base + 'worker.min.js',
    corePath: base + 'tesseract-core-lstm.wasm.js',
    langPath: base,
    cacheMethod: 'none',
    workerBlobURL: false,
    errorHandler: () => {},
  })
  const stop = () => void worker.terminate()
  try {
    signal.throwIfAborted()
    signal.addEventListener('abort', stop)
    return parse((await worker.recognize(file)).data.text)
  } finally {
    signal.removeEventListener('abort', stop)
    stop()
  }
}
