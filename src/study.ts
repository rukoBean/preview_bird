import { shallowRef } from 'vue'
import { catalog, type CatalogBird } from './practice'

const storageKey = 'shijiu:mastered-birds:v1'
const totalRecords = (bird: CatalogBird) => Object.values(bird.years).reduce<number>((sum, count) => sum + (count ?? 0), 0)

export const studyBirds = catalog.filter((bird) => bird.images.length || bird.audios.length)
  .sort((a, b) => totalRecords(b) - totalRecords(a) || a.nameZh.localeCompare(b.nameZh, 'zh-CN'))

function readMastered(): Set<string> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (Array.isArray(saved)) return new Set(saved.filter((id) => typeof id === 'string'))
  } catch {
    // Use an empty set when browser storage cannot be read.
  }
  return new Set()
}

export const masteredBirdIds = shallowRef(readMastered())

export function toggleMastered(id: string) {
  const next = new Set(masteredBirdIds.value)
  if (!next.delete(id)) next.add(id)
  masteredBirdIds.value = next
  try {
    localStorage.setItem(storageKey, JSON.stringify([...next]))
  } catch {
    // Keep the marks in memory for this session.
  }
}
