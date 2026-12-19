import { downloadBlob, pickVideoMime, timestampSlug } from './canvasCapture'

export function canCaptureScreen(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    !!navigator.mediaDevices &&
    typeof navigator.mediaDevices.getDisplayMedia === 'function'
  )
}

type DisplayMediaOptionsEx = DisplayMediaStreamOptions & {
  preferCurrentTab?: boolean
  selfBrowserSurface?: 'include' | 'exclude'
}

async function openDisplayStream(frameRate: number): Promise<MediaStream> {
  const options: DisplayMediaOptionsEx = {
    video: { frameRate: { ideal: frameRate, max: 60 } },
    audio: false,
    preferCurrentTab: true,
    selfBrowserSurface: 'include',
  }
  return navigator.mediaDevices.getDisplayMedia(options)
}

export type CaptureAspect = 'native' | '9:16'

interface CropRect {
  sx: number
  sy: number
  sw: number
  sh: number
  outW: number
  outH: number
}

function toEven(n: number): number {
  const v = Math.floor(n)
  return v % 2 === 0 ? v : Math.max(2, v - 1)
}

/** Computes a centered 9:16 cover crop with even output dimensions (safe for H.264/MP4). */
function compute9x16Crop(srcW: number, srcH: number): CropRect {
  const targetRatio = 9 / 16
  const srcRatio = srcW / Math.max(srcH, 1)

  let sw = srcW
  let sh = srcH
  if (srcRatio > targetRatio) {
    sw = srcH * targetRatio
  } else {
    sh = srcW / targetRatio
  }

  const sx = (srcW - sw) * 0.5
  const sy = (srcH - sh) * 0.5

  // Cap at 1080×1920 while preserving source sharpness and exact even dimensions
  const scale = Math.min(1, 1080 / Math.max(sw, 1), 1920 / Math.max(sh, 1))
  let outH = toEven(sh * scale)
  let outW = toEven((outH * 9) / 16)
  if (outW > srcW) {
    outW = toEven(srcW)
    outH = toEven((outW * 16) / 9)
  }

  return { sx, sy, sw, sh, outW, outH }
}

/** Screen capture of the current tab/window as PNG (native or centered 9:16 vertical crop). */
export async function captureScreenPng(
  baseName: string,
  aspect: CaptureAspect = 'native'
): Promise<boolean> {
  if (!canCaptureScreen()) return false
  let stream: MediaStream | null = null
  try {
    stream = await openDisplayStream(30)
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.srcObject = stream
    await video.play()
    // Let the compositor deliver a clean frame (hides the share banner flash).
    await new Promise((r) => window.setTimeout(r, 450))
    const w = video.videoWidth
    const h = video.videoHeight
    if (!w || !h) return false
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return false

    if (aspect === '9:16') {
      const crop = compute9x16Crop(w, h)
      canvas.width = crop.outW
      canvas.height = crop.outH
      ctx.drawImage(
        video,
        crop.sx,
        crop.sy,
        crop.sw,
        crop.sh,
        0,
        0,
        crop.outW,
        crop.outH
      )
    } else {
      canvas.width = w
      canvas.height = h
      ctx.drawImage(video, 0, 0, w, h)
    }

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png')
    )
    if (!blob) return false
    const suffix = aspect === '9:16' ? '-9x16' : ''
    downloadBlob(blob, `${baseName}${suffix}-${timestampSlug()}.png`)
    return true
  } catch {
    return false
  } finally {
    stream?.getTracks().forEach((t) => t.stop())
  }
}

export interface ScreenRecorderHandle {
  stop: () => void
}

/** Records the screen/tab to MP4 (when supported) or WebM (native or live 9:16 crop). */
export async function recordScreenVideo(
  baseName: string,
  onStop: (saved: boolean) => void,
  aspect: CaptureAspect = 'native'
): Promise<ScreenRecorderHandle | null> {
  const mime = pickVideoMime()
  if (!canCaptureScreen() || !mime) return null
  let displayStream: MediaStream
  try {
    displayStream = await openDisplayStream(60)
  } catch {
    return null
  }

  let recordStream: MediaStream = displayStream
  let cleanupCrop: (() => void) | null = null

  if (aspect === '9:16') {
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.srcObject = displayStream
    try {
      await video.play()
    } catch {
      displayStream.getTracks().forEach((t) => t.stop())
      return null
    }

    const waitDims = () =>
      new Promise<void>((resolve) => {
        if (video.videoWidth && video.videoHeight) return resolve()
        const onMeta = () => {
          video.removeEventListener('loadedmetadata', onMeta)
          resolve()
        }
        video.addEventListener('loadedmetadata', onMeta)
        window.setTimeout(resolve, 600)
      })
    await waitDims()

    const srcW = video.videoWidth
    const srcH = video.videoHeight
    if (!srcW || !srcH || typeof HTMLCanvasElement.prototype.captureStream !== 'function') {
      video.pause()
      video.srcObject = null
      displayStream.getTracks().forEach((t) => t.stop())
      return null
    }

    const crop = compute9x16Crop(srcW, srcH)
    const canvas = document.createElement('canvas')
    canvas.width = crop.outW
    canvas.height = crop.outH
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      video.pause()
      video.srcObject = null
      displayStream.getTracks().forEach((t) => t.stop())
      return null
    }

    let rafId = 0
    let active = true
    const renderCropFrame = () => {
      if (!active) return
      if (video.readyState >= 2) {
        ctx.drawImage(
          video,
          crop.sx,
          crop.sy,
          crop.sw,
          crop.sh,
          0,
          0,
          crop.outW,
          crop.outH
        )
      }
      rafId = requestAnimationFrame(renderCropFrame)
    }
    renderCropFrame()

    const croppedStream = canvas.captureStream(60)
    recordStream = croppedStream
    cleanupCrop = () => {
      active = false
      if (rafId) cancelAnimationFrame(rafId)
      croppedStream.getTracks().forEach((t) => t.stop())
      video.pause()
      video.srcObject = null
    }
  }

  let recorder: MediaRecorder
  try {
    recorder = new MediaRecorder(recordStream, {
      mimeType: mime,
      videoBitsPerSecond: 14_000_000,
    })
  } catch {
    cleanupCrop?.()
    displayStream.getTracks().forEach((t) => t.stop())
    return null
  }

  const chunks: Blob[] = []
  const suffix = aspect === '9:16' ? '-9x16' : ''
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data)
  }
  recorder.onstop = () => {
    cleanupCrop?.()
    displayStream.getTracks().forEach((t) => t.stop())
    if (chunks.length === 0) return onStop(false)
    const ext = mime.startsWith('video/mp4') ? 'mp4' : 'webm'
    downloadBlob(
      new Blob(chunks, { type: mime.split(';')[0] }),
      `${baseName}${suffix}-${timestampSlug()}.${ext}`
    )
    onStop(true)
  }
  // The user can end sharing from the browser UI.
  displayStream.getVideoTracks()[0]?.addEventListener('ended', () => {
    if (recorder.state !== 'inactive') recorder.stop()
  })

  recorder.start(250)
  return {
    stop: () => {
      if (recorder.state !== 'inactive') recorder.stop()
    },
  }
}
