export type Tier = 1 | 2 | 3 | 4 | 5 | 6
export type MediaType = 'image' | 'audio'

export interface MediaAsset {
  id?: string
  speciesId: string
  type: MediaType
  /** 图片=full（≤1280px，答题主图）；音频=mp3。不可转码/下载失败时为原始文件或源站地址 */
  url: string
  /** 图片多分辨率（C2）：缩略图（320px），小尺寸展示用 */
  thumbUrl?: string
  /** 图片多分辨率（C2）：母版原分辨率，点击放大与海报背景用 */
  xlUrl?: string
  /** 图片多分辨率（C2）：AVIF 版 full，浏览器支持时优先 */
  avifUrl?: string
  /** 图片多分辨率（C2）：ThumbHash（base64），解码出模糊占位图 */
  thumbhash?: string
  license: string
  licenseUrl?: string
  /** 原始许可标识（XC 的完整 URL / iNat 短码） */
  licenseRaw?: string
  author: string
  source: string // 'Xeno-canto' | 'iNaturalist' | ...
  sourceUrl: string
  /** 源站直链（下载母版前的 URL；与官网比对用，manifest v2 起） */
  originalUrl?: string
  /** 源站稳定 id（iNat observation/photo id 或 XC recording id，manifest v2 起） */
  sourceId?: string
  quality?: 'A' | 'B' | 'C' | 'D' | 'E'
  durationSec?: number
  /** ND 等不可转码的素材为 false（占位/派生均不做） */
  transcode?: boolean
  /** 观测月份 1–12（021 M1：构建期自 XC date / iNat observed_on 捕获；旧 manifest 需重建 bank） */
  month?: number
  /** 来自人工覆盖表 */
  overridden?: boolean
}

export interface Question {
  id: string
  tier: Tier
  type: MediaType
  media: MediaAsset
  answer: string
  options: string[]
  /** L6 的选项素材，按 options 的顺序排列。 */
  optionsMedia?: MediaAsset[]
  timeLimitSec?: number
}
