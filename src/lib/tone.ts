import type { Tone } from '../types'

/**
 * 读取图片平均亮度，决定壁纸模式用浅色字还是深色字。
 * 中心区域（时间所在位置）权重更高，避免只看了整张图的平均而文字恰好落在亮/暗相反的区域。
 *
 * 只有同源或带 CORS 头的图片才能读像素（Bing 图片 CDN 有 `access-control-allow-origin: *`）；
 * 读不到时返回 null，由设置里的「文字明暗」手动指定。
 */
export async function analyzeTone(src: string): Promise<Tone | null> {
  try {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.decoding = 'async'

    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new Error('image-load-failed'))
      image.src = src
    })

    const size = 48
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return null

    ctx.drawImage(image, 0, 0, size, size)
    const { data } = ctx.getImageData(0, 0, size, size)

    let sum = 0
    let weightSum = 0
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const i = (y * size + x) * 4
        const alpha = data[i + 3] / 255
        // sRGB 亮度（Rec.709 权重），对感知亮度足够接近
        const luminance = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255
        const dx = (x + 0.5) / size - 0.5
        const dy = (y + 0.5) / size - 0.5
        const center = Math.max(0, 1 - Math.hypot(dx, dy) * 2.2)
        const weight = (0.35 + center) * alpha
        sum += luminance * weight
        weightSum += weight
      }
    }

    if (weightSum <= 0) return null
    const average = sum / weightSum
    // 略偏向浅色字：中等亮度的照片上，浅色字加极轻投影通常比深色字更稳
    return average < 0.56 ? 'dark' : 'light'
  } catch {
    return null
  }
}
