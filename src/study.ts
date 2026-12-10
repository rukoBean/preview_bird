import { shallowRef } from 'vue'
import { birdsByRecordCount } from './practice'

const storageKey = 'shijiu:mastered-birds:v1'
export const studyBirds = birdsByRecordCount.filter((bird) => bird.images.length || bird.audios.length)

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
