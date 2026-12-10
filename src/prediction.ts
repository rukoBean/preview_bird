import { computed, ref, shallowRef } from 'vue'
import { birdsByRecordCount, catalogById, type CatalogBird } from './practice'

export type Prediction = 'present' | 'absent'
export type PredictionFilter = Prediction | 'pending'
type Decisions = Partial<Record<string, Prediction>>

const storageKey = 'shijiu:predictions:2026-12-19:v1'
export const storageError = ref(false)

function readDecisions(): Decisions {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    if (saved && typeof saved === 'object') {
      return Object.fromEntries(Object.entries(saved).filter(([id, choice]) =>
        catalogById.has(id) && (choice === 'present' || choice === 'absent'),
      ))
    }
  } catch {
    // Invalid or inaccessible storage starts a fresh session.
  }
  return {}
}

const decisions = shallowRef(readDecisions())
export const groups = computed(() => {
  const result: Record<PredictionFilter, CatalogBird[]> = { pending: [], present: [], absent: [] }
  for (const bird of birdsByRecordCount) result[decisions.value[bird.id] ?? 'pending'].push(bird)
  return result
})

window.addEventListener('storage', (event) => {
  if (!storageError.value && (event.key === storageKey || event.key === null)) decisions.value = readDecisions()
})

export function setPrediction(id: string, choice?: Prediction) {
  const next = storageError.value ? { ...decisions.value } : readDecisions()
  if (choice) next[id] = choice
  else delete next[id]
  decisions.value = next
  try {
    localStorage.setItem(storageKey, JSON.stringify(next))
    storageError.value = false
  } catch {
    storageError.value = true
  }
}

export function exportAbsences() {
  const rows = [
    ['中文名', '拉丁学名', '2024 年记录次数', '2025 年记录次数', '2026 年记录次数'],
    ...groups.value.absent.map(bird => [
      bird.nameZh, bird.nameSci, ...[2024, 2025, 2026].map(year => bird.years[year] ?? ''),
    ]),
  ]
  const csv = rows.map(row => row.map(cell => '"' + String(cell).replaceAll('"', '""') + '"').join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = '石臼湖-2026-12-19-预计不会出现的鸟种.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
