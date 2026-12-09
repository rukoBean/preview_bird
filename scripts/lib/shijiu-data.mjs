import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { contentIdOfAsset } from './content-id.mjs'

const YEARS = [2024, 2025, 2026]
const PROVINCES = ['CN-32', 'CN-34']

// CSV 鸟种编号 → 已核对中文名的 UNiaoer 物种标识。
const NAME_MATCHES = new Map([
  ['4296', 'ardea-coromanda'],
  ['4344', 'thinornis-placidus'],
  ['4345', 'thinornis-dubius'],
  ['4346', 'anarhynchus-alexandrinus'],
  ['4523', 'lophospiza-trivirgata'],
  ['4526', 'tachyspiza-gularis'],
  ['4615', 'yungipicus-canicapillus'],
  ['4741', 'coloeus-dauuricus'],
  ['4770', 'parus-cinereus'],
  ['4986', 'suthora-webbiana'],
])

function parseRows(text) {
  const rows = []
  for (const match of text.replace(/^\uFEFF/, '').matchAll(/(?:^|\r?\n)((?:"(?:[^"]|"")*"|[^,\r\n"]*)(?:,(?:"(?:[^"]|"")*"|[^,\r\n"]*))*)(?=\r?\n|$)/g)) {
    if (!match[1]) continue
    rows.push([...match[1].matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,"]*))/g)]
      .map(([, quoted, plain]) => quoted === undefined ? plain : quoted.replaceAll('""', '"')))
  }
  return rows
}

const scientificKey = (name) => name.trim().replace(/\s+/g, ' ').toLowerCase()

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
  const byScientific = new Map()
  for (const bird of manifest) {
    const key = scientificKey(bird.nameSci)
    // Reject ambiguous keys rather than accepting whichever entry was read last.
    byScientific.set(key, byScientific.has(key) ? null : bird)
  }

  const checklist = new Map()
  for (const year of YEARS) {
    const file = `${year % 100}年.csv`
    const [header, ...rows] = parseRows(readFileSync(join(checklistRoot, file), 'utf8'))
    const columns = ['鸟种编号', '中文名', '拉丁学名', '记录次数'].map((name) => header?.indexOf(name) ?? -1)
    if (columns.includes(-1)) throw new Error(`${file}: missing species columns`)
    const [idCol, nameCol, sciCol, countCol] = columns
    for (const row of rows) {
      const [csvId, name, scientific, rawCount] = [row[idCol], row[nameCol], row[sciCol], row[countCol]]
      if (!csvId && !scientific) continue
      const alias = NAME_MATCHES.get(csvId)
      const bird = alias ? byId.get(alias) : byScientific.get(scientificKey(scientific ?? ''))
      if (!bird || (alias && bird.nameZh !== name)) throw new Error(`${file}: unresolved species ${csvId}`)
      if (!/^\d+$/.test(rawCount ?? '') || !Number.isSafeInteger(Number(rawCount))) {
        throw new Error(`${file}: invalid count for ${csvId}`)
      }
      const entry = checklist.get(bird.id) ?? { csvNames: new Set(), years: {} }
      if (year in entry.years) throw new Error(`${file}: duplicate species ${bird.id}`)
      entry.csvNames.add(name)
      entry.years[year] = Number(rawCount)
      checklist.set(bird.id, entry)
    }
  }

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
  const taxonKeys = new Set([...checklist.keys()].map((id) => byId.get(id).taxonKey))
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
      commonness: bird.commonness, quizExcluded: bird.quizExcluded,
      playableImage: !bird.quizExcluded && bird.playableImage && images.length > 0,
      playableAudio: !bird.quizExcluded && bird.playableAudio && audios.length > 0,
      desc: bird.desc ?? '', location: bird.location ?? '', habit: bird.habit ?? '',
      images, audios, image: null, audio: null,
    }
  }

  const catalog = [...checklist].map(([id, entry]) => {
    const bird = byId.get(id)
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
