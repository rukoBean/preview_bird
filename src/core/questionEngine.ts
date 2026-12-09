import type { MediaAsset, MediaType, Question, Tier } from '@/types'
import type { BankSpecies } from './bank'
import { L6_TIERS, TIERS, timeLimitFor, type DistractorStrategy } from './difficulty'

export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = a[i]!
    a[i] = a[j]!
    a[j] = tmp
  }
  return a
}

function assetsOf(bird: BankSpecies, type: MediaType): MediaAsset[] {
  return type === 'image' ? bird.images : bird.audios
}

export function speciesPlayable(bird: BankSpecies, type: MediaType): boolean {
  return assetsOf(bird, type).length > 0
}

function orderDistractors(target: BankSpecies, pool: BankSpecies[], strategy: DistractorStrategy) {
  const others = pool.filter((bird) => bird.id !== target.id)
  const same = shuffle(others.filter((bird) => bird.family && bird.family === target.family))
  const diff = shuffle(others.filter((bird) => !(bird.family && bird.family === target.family)))

  if (strategy === 'cross') return [...diff, ...same]
  if (strategy === 'same') return [...same, ...diff]
  return [...same.slice(0, 1), ...diff, ...same.slice(1)]
}

function uniqueBirdsById(birds: BankSpecies[]) {
  const seen = new Set<string>()
  return birds.filter((bird) => {
    if (seen.has(bird.id)) return false
    seen.add(bird.id)
    return true
  })
}

function pickDistractors(answer: BankSpecies, candidates: BankSpecies[], count: number) {
  const used = new Set([answer.nameZh])
  const picked: BankSpecies[] = []
  for (const bird of candidates) {
    if (picked.length >= count) break
    if (used.has(bird.nameZh)) continue
    used.add(bird.nameZh)
    picked.push(bird)
  }
  return picked
}

interface BuildOptions {
  type: MediaType
  count: number
  tier: Tier
  distractorPool: BankSpecies[]
}

export function buildQuestions(bank: BankSpecies[], opts: BuildOptions): Question[] {
  const { type, count, tier, distractorPool } = opts
  const cfg = TIERS[tier]
  const candidates = bank.filter((bird) => bird.nameZh && speciesPlayable(bird, type))
  const tiered = candidates.filter((bird) => cfg.commonness.includes(bird.commonness))
  const pool = tiered.length >= Math.min(count, 4) ? tiered : candidates
  const selected = shuffle(uniqueBirdsById(pool)).slice(0, count)
  const namedDistractors = distractorPool.filter((bird) => bird.nameZh)

  return selected.map((bird, i) => {
    const assets = assetsOf(bird, type)
    const poolSize = Math.min(cfg.mediaPoolSize, assets.length)
    const media = assets[poolSize <= 1 ? 0 : Math.floor(Math.random() * poolSize)]!
    const ordered = orderDistractors(bird, namedDistractors, cfg.distractor)
    const options = shuffle([bird, ...pickDistractors(bird, ordered, cfg.optionCount - 1)])
    return {
      id: `${bird.id}-${type}-${i}`,
      tier,
      type,
      media,
      answer: bird.nameZh,
      options: options.map((option) => option.nameZh),
      timeLimitSec: timeLimitFor(cfg, type),
    }
  })
}

/** L6：鸟名作题干，照片或录音作选项。 */
export function buildNameQuestions(
  bank: BankSpecies[],
  { type, count, speciesPool }: { type: MediaType; count: number; speciesPool: ReadonlySet<string> },
): Question[] {
  const cfg = L6_TIERS[type]
  const pool = bank.filter((bird) => bird.nameZh && speciesPlayable(bird, type))
  const scoped = pool.filter((bird) => speciesPool.has(bird.id))
  if (pool.length < cfg.optionCount) return []

  const answers = shuffle(uniqueBirdsById(scoped))
  const distractors = shuffle(uniqueBirdsById(pool))
  const usedNames = new Set<string>()
  const questions: Question[] = []

  for (const bird of answers) {
    if (questions.length >= count) break
    if (usedNames.has(bird.nameZh)) continue

    const ordered = orderDistractors(bird, distractors, 'same')
    const picked = pickDistractors(bird, ordered, cfg.optionCount - 1)
    if (picked.length < cfg.optionCount - 1) continue

    usedNames.add(bird.nameZh)
    const options = shuffle([bird, ...picked])
    questions.push({
      id: `${bird.id}-${type}-${questions.length}`,
      tier: 6,
      type,
      media: assetsOf(bird, type)[0]!,
      answer: bird.nameZh,
      options: options.map((option) => option.nameZh),
      optionsMedia: options.map((option) => assetsOf(option, type)[0]!),
      timeLimitSec: cfg.timeLimitSec,
    })
  }
  return questions
}
