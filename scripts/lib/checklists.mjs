import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const YEARS = [2024, 2025, 2026]

// CSV 鸟种编号 → 已核对中文名的 UNiaoer 物种标识。
const NAME_MATCHES = new Map([
  ['4296', 'ardea-coromanda'],
  ['4344', 'thinornis-placidus'],
  ['4345', 'thinornis-dubius'],
  ['4346', 'anarhynchus-alexandrinus'],
  ['4523', 'lophospiza-trivirgata'],
  ['4529', 'astur-gentilis'],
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

export function readChecklists(checklistRoot, species, watchFile) {
  const byId = new Map(species.map((bird) => [bird.id, bird]))
  const byScientific = new Map()
  for (const bird of species) {
    const key = scientificKey(bird.nameSci)
    // Reject ambiguous keys rather than accepting whichever entry was read last.
    byScientific.set(key, byScientific.has(key) ? null : bird)
  }

  const checklist = new Map()
  for (const year of YEARS) {
    const file = `${year % 100}.csv`
    const path = join(checklistRoot, file)
    watchFile?.(path)
    const [header, ...rows] = parseRows(readFileSync(path, 'utf8'))
    const columns = ['鸟种编号', '中文名', '拉丁学名', '记录次数'].map((name) => header?.indexOf(name) ?? -1)
    if (columns.includes(-1)) throw new Error(`${file}: missing species columns`)
    const [idCol, nameCol, sciCol, countCol] = columns
    for (const row of rows) {
      const [csvId, name, scientific, rawCount] = [row[idCol], row[nameCol], row[sciCol], row[countCol]]
      if (!csvId && !scientific) continue
      const alias = NAME_MATCHES.get(csvId)
      const bird = alias ? byId.get(alias) : byScientific.get(scientificKey(scientific ?? ''))
      if (!csvId || !name || !scientific || (alias && bird && bird.nameZh !== name)) throw new Error(`${file}: unresolved species ${csvId}`)
      if (!/^\d+$/.test(rawCount ?? '') || !Number.isSafeInteger(Number(rawCount))) {
        throw new Error(`${file}: invalid count for ${csvId}`)
      }
      const id = bird?.id ?? `csv-${csvId}`
      const entry = checklist.get(id) ?? { id, nameZh: name, nameSci: scientific, family: row[header.indexOf('科')] ?? '', csvNames: new Set(), years: {} }
      if (year in entry.years) throw new Error(`${file}: duplicate species ${id}`)
      entry.csvNames.add(name)
      entry.years[year] = Number(rawCount)
      checklist.set(id, entry)
    }
  }
  return checklist
}
