import type { Screen } from '@/model'

const MAX_WIDTH = 1600
const LOGICAL_WIDTH = 1280
const MAX_RATIO = 4

export type Screenshot = Pick<Screen, 'screenshot' | 'size'>

export const imageFiles = (data: DataTransfer | null): File[] => [...(data?.files ?? [])].filter((f) => f.type.startsWith('image/'))

/** Downscales and re-encodes an image so projects stay small. Throws a readable message. */
export async function readScreenshot(file: File): Promise<Screenshot> {
  if (!file.type.startsWith('image/')) throw new Error(`${file.name} is not an image.`)
  const bitmap = await createImageBitmap(file).catch(() => null)
  if (!bitmap) throw new Error(`${file.name} could not be read as an image.`)
  if (bitmap.height > bitmap.width * MAX_RATIO) {
    const { width, height } = bitmap
    bitmap.close()
    throw new Error(`${file.name} is too tall (${width} × ${height}). Crop it to at most ${MAX_RATIO} times its width and try again.`)
  }
  const scale = Math.min(1, MAX_WIDTH / bitmap.width)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const ctx = canvas.getContext('2d')!
  // JPEG has no transparency.
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  let url = canvas.toDataURL('image/webp', 0.85)
  if (!url.startsWith('data:image/webp')) url = canvas.toDataURL('image/jpeg', 0.85)
  return { screenshot: url, size: { width: LOGICAL_WIDTH, height: Math.max(1, Math.round((LOGICAL_WIDTH * canvas.height) / canvas.width)) } }
}
