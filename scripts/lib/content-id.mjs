/**
 * 从 asset 提取「内容 id」—— 唯一标识一条素材（铁律 17）。
 *
 * iNat 图 → `/photos/<photoId>/` · XC 音 → `xeno-canto.org/<fileId>/download`
 * · iNat 音 → `static.inaturalist.org/sounds/<soundId>.`
 *
 * **不能用 `a.sourceId`**：它可能是照片号也可能是观察号（`p.id ?? o.id` 兜底，
 * 实测全库 5,520 个是观察号）。一个观察有多张照片时按 sourceId 判重会误判。
 *
 * @returns 带类型前缀的 key（`photo:123` / `file:456` / `sound:789`），无法提取时 null
 */
export function contentIdOfAsset(asset) {
  const u = String(asset?.originalUrl || asset?.url || '')
  let m = /\/photos\/(\d+)\//.exec(u)
  if (m) return `photo:${m[1]}`
  m = /xeno-canto\.org\/(\d+)\/download/.exec(u)
  if (m) return `file:${m[1]}`
  m = /static\.inaturalist\.org\/sounds\/(\d+)\./.exec(u)
  if (m) return `sound:${m[1]}`
  return null
}
