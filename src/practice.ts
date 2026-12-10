import { ref } from 'vue'
import data from 'virtual:shijiu-catalog'
import type { BankSpecies } from '@/core/bank'
import { buildNameQuestions, buildQuestions, speciesPlayable } from '@/core/questionEngine'
import type { MediaType, Tier } from '@/types'

export type PracticeMode = 'quiz' | 'untimed' | 'review'
export interface CatalogBird extends BankSpecies {
  csvNames: string[]
  years: Partial<Record<number, number>>
  habitat: string
  habits: string
  migration?: string
  description: string
}

export const catalog = [...data.catalog].sort((a, b) => a.nameZh.localeCompare(b.nameZh, 'zh-CN'))
const totalRecords = (bird: CatalogBird) => Object.values(bird.years).reduce<number>((sum, count) => sum + (count ?? 0), 0)
export const birdsByRecordCount = [...catalog].sort((a, b) => totalRecords(b) - totalRecords(a))
export const catalogById = new Map(catalog.map((bird) => [bird.id, bird]))
const distractors = [...data.catalog, ...data.distractors]
export const interferenceAudio = data.catalog.flatMap((bird) =>
  bird.playableAudio ? bird.audios?.slice(0, 1) ?? [] : [],
)
const storageKey = 'shijiu:wrong-birds:v1'

function readWrongBirds(): string[] | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    return Array.isArray(saved) ? [...new Set(saved.filter((id) => catalogById.has(id)))] : []
  } catch {
    return null
  }
}

export const wrongBirdIds = ref(readWrongBirds() ?? [])

export function recordAnswer(id: string, correct: boolean, mode: PracticeMode) {
  if (mode === 'untimed' || !catalogById.has(id)) return
  const ids = new Set(readWrongBirds() ?? wrongBirdIds.value)
  if (!correct) ids.add(id)
  else if (mode === 'review') ids.delete(id)
  wrongBirdIds.value = [...ids]
  try {
    localStorage.setItem(storageKey, JSON.stringify(wrongBirdIds.value))
  } catch {
    // Continue the session if browser storage is unavailable.
  }
}

export function answerPool(type: MediaType, mode: PracticeMode) {
  const ids = new Set(wrongBirdIds.value)
  return data.catalog.filter((bird) => speciesPlayable(bird, type) && (mode !== 'review' || ids.has(bird.id)))
}

export async function makeRound(type: MediaType, tier: Tier, mode: PracticeMode, count: number) {
  const answers = answerPool(type, mode)
  if (tier === 6) {
    const speciesPool = new Set(answers.map((bird) => bird.id))
    return buildNameQuestions(distractors, { type, count, speciesPool })
  }
  return buildQuestions(answers, { type, count, tier, distractorPool: distractors })
}
