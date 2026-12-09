import { renameSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadShijiuData } from './lib/shijiu-data.mjs'

const [checkout, ...extra] = process.argv.slice(2)
if (!checkout || checkout.startsWith('-') || extra.length) {
  console.error('Usage: npm run refresh:data -- /path/to/UNiaoer')
  process.exit(1)
}

const snapshot = fileURLToPath(new URL('../data/shijiu.json', import.meta.url))
const checklistRoot = fileURLToPath(new URL('../data/checklists/', import.meta.url))
const data = loadShijiuData(resolve(checkout), checklistRoot)
const lines = (birds) => birds.map((bird) => `    ${JSON.stringify(bird)}`).join(',\n')
const json = `{\n  "catalog": [\n${lines(data.catalog)}\n  ],\n  "distractors": [\n${lines(data.distractors)}\n  ]\n}\n`

const temporary = `${snapshot}.${process.pid}.tmp`
try {
  writeFileSync(temporary, json)
  renameSync(temporary, snapshot)
} finally {
  rmSync(temporary, { force: true })
}

console.log(`Wrote ${data.catalog.length} catalog entries and ${data.distractors.length} distractor entries.`)
