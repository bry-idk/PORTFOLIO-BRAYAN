export type CaptureKind = 'png' | 'video'

const VIDEO_MIME_CANDIDATES = [
  'video/mp4;codecs=avc1.42E01E',
  'video/webm;codecs=vp9',
  'video/webm;codecs=vp8',
  'video/webm',
]

export function pickVideoMime(): string | null {
  if (typeof MediaRecorder === 'undefined') return null
  for (const mime of VIDEO_MIME_CANDIDATES) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime
    } catch {
      // continue
    }
  }
  return null
}

export function canRecordCanvas(): boolean {
  return (
    typeof HTMLCanvasElement !== 'undefined' &&
    typeof HTMLCanvasElement.prototype.captureStream === 'function' &&
    pickVideoMime() !== null
  )
}

export function timestampSlug(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/** Saves the current frame of a canvas as a lossless PNG. */
export function captureCanvasPng(
  canvas: HTMLCanvasElement,
  baseName: string
): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => {
        if (!blob) return resolve(false)
        downloadBlob(blob, `${baseName}-${timestampSlug()}.png`)
        resolve(true)
      }, 'image/png')
    } catch {
      resolve(false)
    }
  })
}

export interface CanvasRecorderHandle {
  stop: () => void
}

/**
 * Records a canvas (live WebGL) into a downloadable video (MP4 when the browser
 * encodes it, otherwise WebM). Returns null if recording is unsupported.
 */
export function recordCanvasVideo(
  canvas: HTMLCanvasElement,
  baseName: string,
  options: { fps?: number; bitrate?: number; onStop?: (saved: boolean) => void } = {}
): CanvasRecorderHandle | null {
  const mime = pickVideoMime()
  if (!mime || typeof canvas.captureStream !== 'function') return null

  const stream = canvas.captureStream(options.fps ?? 60)
  let recorder: MediaRecorder
  try {
    recorder = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: options.bitrate ?? 12_000_000,
    })
  } catch {
    return null
  }

  const chunks: Blob[] = []
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data)
  }
  recorder.onstop = () => {
    stream.getTracks().forEach((t) => t.stop())
    if (chunks.length === 0) {
      options.onStop?.(false)
      return
    }
    const ext = mime.startsWith('video/mp4') ? 'mp4' : 'webm'
    const blob = new Blob(chunks, { type: mime.split(';')[0] })
    downloadBlob(blob, `${baseName}-${timestampSlug()}.${ext}`)
    options.onStop?.(true)
  }

  recorder.start(250)
  return {
    stop: () => {
      if (recorder.state !== 'inactive') recorder.stop()
    },
  }
}
