import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { readChecklists } from './checklists.mjs'
import { contentIdOfAsset } from './content-id.mjs'

const PROVINCES = ['CN-32', 'CN-34']

function mediaFor(assets, type, limit) {
  return (assets?.[type] ?? []).slice(0, limit).map((item) => ({
    speciesId: item.speciesId,
    type: item.type,
    url: item.url,
    thumbUrl: item.thumbUrl,
    xlUrl: item.xlUrl,
    license: item.license,
    licenseUrl: item.licenseUrl,
    author: item.author,
    source: item.source,
    sourceUrl: item.sourceUrl,
  }))
}

export function loadShijiuData(root, checklistRoot) {
  const read = (file) => readFileSync(join(root, file), 'utf8')
  const json = (file) => JSON.parse(read(file))
  const manifest = json('public/data/manifest-meta.json').species
  const byId = new Map(manifest.map((bird) => [bird.id, bird]))
  const checklist = readChecklists(checklistRoot, manifest)
  const provinceRows = json('public/data/region-provinces/CN.json').bySpecies
  const distractors = Object.entries(provinceRows)
    .filter(([id, counts]) => !checklist.has(id) && PROVINCES.some((code) => counts[code] > 0))
    .map(([id]) => byId.get(id))
    .filter((bird) => bird?.nameZh && !bird.quizExcluded)

  const selected = new Set([...checklist.keys(), ...distractors.map((bird) => bird.id)])
  const assets = new Map()
  const owners = new Map()
  const shared = new Set()
  for (const file of readdirSync(join(root, 'public/data/assets'))) {
    if (!file.endsWith('.json')) continue
    for (const [id, record] of Object.entries(json(`public/data/assets/${file}`).species ?? {})) {
      if (selected.has(id)) assets.set(id, record)
      for (const asset of [...(record.images ?? []), ...(record.audios ?? [])]) {
        const contentId = contentIdOfAsset(asset)
        if (contentId && owners.has(contentId) && owners.get(contentId) !== id) shared.add(contentId)
        if (contentId) owners.set(contentId, id)
      }
    }
  }
  if (shared.size) throw new Error(`${shared.size} media content IDs have multiple species owners`)

  const habitatCodes = json('public/data/iucn-habitat-codes.json').codes
  const traits = new Map()
  const taxonKeys = new Set([...checklist.keys()].map((id) => byId.get(id)?.taxonKey))
  for (const file of readdirSync(join(root, 'public/data/traits'))) {
    if (!file.endsWith('.json') || file === 'index.json') continue
    for (const [key, entry] of Object.entries(json(`public/data/traits/${file}`).byTaxonKey ?? {})) {
      if (taxonKeys.has(key)) traits.set(key, entry)
    }
  }

  function bankEntry(bird, limit) {
    const media = assets.get(bird.id)
    for (const asset of [...(media?.images ?? []), ...(media?.audios ?? [])]) {
      if (asset.speciesId !== bird.id) throw new Error(`Incorrect media owner for ${bird.id}`)
    }
    const images = mediaFor(media, 'images', limit)
    const audios = mediaFor(media, 'audios', limit)
    return {
      id: bird.id, nameZh: bird.nameZh, nameSci: bird.nameSci, family: bird.family,
      commonness: bird.commonness ?? 0, quizExcluded: bird.quizExcluded,
      playableImage: !bird.quizExcluded && !!bird.playableImage && images.length > 0,
      playableAudio: !bird.quizExcluded && !!bird.playableAudio && audios.length > 0,
      desc: bird.desc ?? '', location: bird.location ?? '', habit: bird.habit ?? '',
      images, audios, image: null, audio: null,
    }
  }

  const catalog = [...checklist].map(([id, entry]) => {
    const bird = byId.get(id) ?? entry
    const profile = bird.profile
    const trait = traits.get(bird.taxonKey)
    return {
      ...bankEntry(bird, 5),
      csvNames: [...entry.csvNames],
      years: entry.years,
      habitat: profile?.habitatZh || (profile?.habitatCodes ?? [])
        .map((code) => habitatCodes[code]?.zhShort || habitatCodes[code]?.zh).filter(Boolean).join('、'),
      habits: profile?.habitZh || bird.habit || '',
      migration: profile?.migration,
      description: trait?.text?.zh || bird.desc || '',
    }
  })
  return { catalog, distractors: distractors.map((bird) => bankEntry(bird, 1)) }
}
