<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowRight, AudioLines, ChevronLeft, ChevronRight, Image as ImageIcon, Timer } from 'lucide-vue-next'
import AnswerReview from '@/components/AnswerReview.vue'
import AttributionLine from '@/components/AttributionLine.vue'
import GalleryMedia from '@/components/GalleryMedia.vue'
import MediaRecording, { pauseRecording } from '@/components/MediaRecording.vue'
import OptionMediaList from '@/components/OptionMediaList.vue'
import SpeciesGallery from '@/components/SpeciesGallery.vue'
import { TIERS } from '@/core/difficulty'
import { secondsUntilReveal } from '@/core/pacing'
import { shuffle } from '@/core/questionEngine'
import type { MediaAsset, Question } from '@/types'
import { catalogById, interferenceAudio, recordAnswer, type PracticeMode } from './practice'
import BirdInfo from './BirdInfo.vue'

interface Evidence {
  media: MediaAsset
  number: number
}

interface Answer {
  question: Question
  chosen: string | null
  skipped: boolean
  background: MediaAsset[]
  switchedClue?: Evidence
}

const props = defineProps<{ questions: Question[]; mode: PracticeMode }>()
const emit = defineEmits<{ close: [] }>()
const { t } = useI18n()
const LETTERS = 'ABCDEF'
const index = ref(0)
const answers = ref<Answer[]>([])
const current = computed(() => props.questions[index.value])
const submitted = computed(() => answers.value[index.value])
const reverse = computed(() => current.value?.tier === 6)
const limit = computed(() => props.mode === 'quiz' ? current.value?.timeLimitSec : undefined)
const remaining = ref<number | null>(null)
const deadlineStarted = ref(false)
const optionsReady = ref(0)
const mediaFailed = ref(false)
const stemAudio = ref<InstanceType<typeof MediaRecording> | null>(null)
const mediaOptions = ref<InstanceType<typeof OptionMediaList> | null>(null)
const currentBird = computed(() => current.value && catalogById.get(current.value.media.speciesId))
const evidenceOptions = computed<Evidence[]>(() => {
  const opening = current.value?.media
  if (!opening || reverse.value) return []
  const numbered = [currentBird.value?.images ?? [], currentBird.value?.audios ?? []]
    .flatMap((assets) => assets.map((media, i) => ({ media, number: i + 1 })))
  if (!numbered.some(({ media }) => media.url === opening.url)) numbered.unshift({ media: opening, number: 1 })
  return numbered
})
const selectedClueIndex = ref<number | null>(null)
const activeClueIndex = computed(() => selectedClueIndex.value ??
  evidenceOptions.value.findIndex(({ media }) => media.url === current.value?.media.url),
)
const activeEvidence = computed(() => evidenceOptions.value[activeClueIndex.value])
const activeMedia = computed(() => activeEvidence.value?.media)
const canBrowseEvidence = computed(() => !submitted.value && evidenceOptions.value.length > 1)
const evidenceStrip = ref<HTMLElement | null>(null)
const failedThumbnails = ref(new Set<string>())
const reveal = computed(() => current.value && !reverse.value && !submitted.value
  ? secondsUntilReveal(limit.value, remaining.value, TIERS[current.value.tier].optionRevealSec)
  : null)
const score = computed(() => answers.value.filter((entry) => entry.chosen === entry.question.answer).length)
const backgroundCredits = ref<MediaAsset[]>([])
const backgroundPlayers: HTMLAudioElement[] = []
const openGallery = ref<number | null>(null)
let interval: ReturnType<typeof setInterval> | undefined

function stopMedia() {
  clearInterval(interval)
  stemAudio.value?.stopPlayback()
  mediaOptions.value?.stopPlayback()
  for (const audio of backgroundPlayers.splice(0)) {
    audio.pause()
    audio.removeAttribute('src')
  }
}

function evidenceLabel({ media, number }: Evidence) {
  return t(`gallery.${media.type}`, { count: number })
}

function selectEvidence(clue: number) {
  if (!canBrowseEvidence.value || clue === activeClueIndex.value || !evidenceOptions.value[clue]) return
  stemAudio.value?.stopPlayback()
  mediaFailed.value = false
  selectedClueIndex.value = clue
}

function stepEvidence(delta: number) {
  const count = evidenceOptions.value.length
  selectEvidence((activeClueIndex.value + delta + count) % count)
}

function photoSettled(event: Event, ok: boolean) {
  if (!(event.currentTarget as HTMLImageElement).isConnected) return
  if (ok) startClock()
  else mediaFailed.value = true
}

function toggleGallery(index: number) {
  pauseRecording()
  openGallery.value = openGallery.value === index ? null : index
}

function startClock() {
  const question = current.value
  if (!question || !limit.value || deadlineStarted.value || submitted.value || mediaFailed.value) return
  deadlineStarted.value = true
  remaining.value = limit.value
  const deadline = performance.now() + limit.value * 1000
  interval = setInterval(() => {
    remaining.value = Math.max(0, (deadline - performance.now()) / 1000)
    if (remaining.value === 0) submit(null)
  }, 80)

  if (question.tier === 5) {
    const clips = shuffle(interferenceAudio.filter((clip) => clip.speciesId !== question.media.speciesId))
      .slice(0, question.type === 'image' ? 2 : 1)
    for (const clip of clips) {
      const player = new Audio()
      player.crossOrigin = 'anonymous'
      player.volume = question.type === 'image' ? 0.35 : 0.25
      player.loop = true
      player.src = clip.url
      backgroundPlayers.push(player)
      player.play().then(() => {
        if (backgroundPlayers.includes(player)) backgroundCredits.value.push(clip)
      }).catch(() => {})
    }
  }
}

function optionSettled(ok: boolean) {
  if (!ok) {
    mediaFailed.value = true
    stopMedia()
    return
  }
  optionsReady.value++
  if (optionsReady.value >= (current.value?.optionsMedia?.length ?? 1)) startClock()
}

function submit(chosen: string | null, skipped = false) {
  const question = current.value
  if (!question || submitted.value) return
  if (chosen !== null && (reveal.value || mediaFailed.value ||
    (reverse.value && question.type === 'image' && optionsReady.value < question.options.length))) return

  stopMedia()
  const evidence = activeEvidence.value
  const switchedClue = evidence?.media.url === question.media.url ? undefined : evidence
  answers.value.push({ question, chosen, skipped, background: [...backgroundCredits.value], switchedClue })
  if (!skipped) recordAnswer(question.media.speciesId, chosen === question.answer, props.mode)
  if (props.mode === 'quiz' && !reverse.value) next()
}

function next() {
  index.value++
  window.scrollTo({ top: 0 })
}

function onKey(event: KeyboardEvent) {
  const question = current.value
  if (!question || submitted.value || event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
    (event.target instanceof Element && event.target.closest('input, select, audio, dialog, .question-evidence'))) return
  const option = /^[1-6]$/.test(event.key) ? Number(event.key) - 1 : LETTERS.indexOf(event.key.toUpperCase())
  if (option < 0 || option >= question.options.length) return
  event.preventDefault()
  if (reverse.value) mediaOptions.value?.pressIndex(option)
  else submit(question.options[option] ?? null)
}

watch(index, () => {
  stopMedia()
  remaining.value = null
  deadlineStarted.value = false
  optionsReady.value = 0
  mediaFailed.value = false
  selectedClueIndex.value = null
  backgroundCredits.value = []
}, { flush: 'sync' })

watch([evidenceStrip, activeClueIndex], ([strip]) => {
  const selected = strip?.querySelector('[aria-pressed="true"]')
  if (!strip || !selected) return
  const viewport = strip.getBoundingClientRect()
  const tile = selected.getBoundingClientRect()
  const inset = 6
  if (tile.left < viewport.left + inset) strip.scrollLeft += tile.left - viewport.left - inset
  else if (tile.right > viewport.right - inset) strip.scrollLeft += tile.right - viewport.right + inset
}, { flush: 'post' })

onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => {
  window.removeEventListener('keydown', onKey)
  stopMedia()
})
</script>

<template>
  <template v-if="current">
    <header class="page-heading spread round-heading">
      <div>
        <p class="meta">{{ t(`shijiu.${mode}`) }} · L{{ current.tier }}</p>
        <h1>{{ t('shijiu.position', { current: index + 1, total: questions.length }) }}</h1>
      </div>
      <p v-if="limit && !submitted" class="timer-chip" :aria-label="t('shijiu.timeLeft')">
        <Timer :size="18" aria-hidden="true" /> {{ t('shijiu.seconds', { count: Math.ceil(remaining ?? limit) }) }}
      </p>
    </header>

    <section :key="current.id" class="panel round-panel">
      <template v-if="current.optionsMedia">
        <h2 class="name-stem">{{ current.answer }}</h2>
        <OptionMediaList
          ref="mediaOptions"
          :options="current.options"
          :options-media="current.optionsMedia"
          :type="current.type"
          :answer="current.answer"
          :chosen="submitted ? submitted.chosen ?? ' ' : null"
          :hint-key="current.type === 'image' ? 'shijiu-l6' : undefined"
          @select="submit"
          @media-settled="optionSettled"
          @audio-started="startClock"
        />
      </template>
      <template v-else-if="activeMedia && activeEvidence">
        <div class="question-evidence" role="group" :aria-label="t('shijiu.evidence')">
          <div class="evidence-stage" :class="{ 'can-browse': canBrowseEvidence }">
            <button v-if="canBrowseEvidence" class="secondary evidence-arrow previous" type="button" :aria-label="t('shijiu.previousClue')" @click="stepEvidence(-1)">
              <ChevronLeft :size="22" aria-hidden="true" />
            </button>
            <p v-if="canBrowseEvidence" class="evidence-current meta" aria-live="polite">{{ evidenceLabel(activeEvidence) }}</p>
            <button v-if="canBrowseEvidence" class="secondary evidence-arrow next" type="button" :aria-label="t('shijiu.nextClue')" @click="stepEvidence(1)">
              <ChevronRight :size="22" aria-hidden="true" />
            </button>
            <div class="evidence-media">
              <img
                v-if="activeMedia.type === 'image'" :key="activeMedia.url" class="question-photo"
                :src="activeMedia.url" :alt="t('shijiu.questionImage')" @load="photoSettled($event, true)" @error="photoSettled($event, false)"
              />
              <MediaRecording
                v-else :key="activeMedia.url" ref="stemAudio" class="question-audio"
                :url="activeMedia.url" :label="t('shijiu.questionAudio')" @playing="startClock" @error="mediaFailed = true"
              />
            </div>
          </div>
          <div v-if="canBrowseEvidence" ref="evidenceStrip" class="evidence-strip">
            <button
              v-for="(evidence, i) in evidenceOptions" :key="evidence.media.url" type="button" class="evidence-tile"
              :aria-label="evidenceLabel(evidence)" :aria-pressed="i === activeClueIndex" @click="selectEvidence(i)"
            >
              <img
                v-if="evidence.media.type === 'image' && evidence.media.thumbUrl && !failedThumbnails.has(evidence.media.thumbUrl)"
                :src="evidence.media.thumbUrl" alt="" loading="lazy" @error="failedThumbnails.add(evidence.media.thumbUrl)"
              />
              <span v-else aria-hidden="true">
                <ImageIcon v-if="evidence.media.type === 'image'" :size="18" />
                <AudioLines v-else :size="18" />
                {{ evidence.number }}
              </span>
            </button>
          </div>
        </div>
        <p v-if="reveal && !mediaFailed" class="status">{{ deadlineStarted ? t('shijiu.revealIn', { count: reveal }) : activeMedia.type === 'audio' ? t('shijiu.startWithAudio') : t('shijiu.loadingPhoto') }}</p>
        <div v-else-if="submitted || !mediaFailed" class="text-options">
          <button
            v-for="(option, optionIndex) in current.options" :key="option" type="button"
            :disabled="!!submitted"
            :class="{ correct: submitted && option === current.answer, wrong: submitted && submitted.chosen === option && option !== current.answer }"
            @click="submit(option)"
          >
            <span class="option-letter">{{ LETTERS[optionIndex] }}</span>{{ option }}
          </button>
        </div>
      </template>
      <div v-if="mediaFailed && !submitted" class="failure" role="status">
        <p>{{ t('shijiu.mediaFailed') }}</p>
        <button type="button" class="secondary" @click="submit(null, true)">{{ t('shijiu.skip') }}</button>
      </div>

      <template v-if="submitted">
        <AnswerReview
          v-if="current.optionsMedia && !submitted.skipped" :options="current.options" :options-media="current.optionsMedia"
          :answer="current.answer" :chosen="submitted.chosen"
        />
        <AttributionLine v-if="!current.optionsMedia" :media="activeMedia" />
        <BirdInfo v-if="mode !== 'quiz' && currentBird && !submitted.skipped" :bird="currentBird" show-media />
        <button class="primary" type="button" @click="next">
          {{ index + 1 === questions.length ? t('shijiu.resultLink') : t('shijiu.next') }}
          <ArrowRight :size="18" aria-hidden="true" />
        </button>
      </template>
    </section>
  </template>
  <template v-else>
    <header class="page-heading spread">
      <h1>{{ t('shijiu.results') }}</h1>
      <p class="meta">{{ t('shijiu.score', { score, count: answers.length - answers.filter((entry) => entry.skipped).length }) }}</p>
    </header>
    <div class="actions">
      <button type="button" class="primary" @click="emit('close')">{{ t('shijiu.again') }}</button>
      <RouterLink class="secondary" to="/profile">{{ t('shijiu.wrongBook') }}</RouterLink>
    </div>
    <ol class="result-list">
      <li v-for="(entry, itemIndex) in answers" :key="entry.question.id" class="panel">
        <header class="spread result-heading">
          <h2><RouterLink :to="`/species/${entry.question.media.speciesId}`">{{ itemIndex + 1 }}. {{ entry.question.answer }}</RouterLink></h2>
          <span :class="entry.chosen === entry.question.answer ? 'correct-text' : 'muted'">
            {{ entry.skipped ? t('shijiu.skipped') : entry.chosen === entry.question.answer ? t('shijiu.correct') : entry.chosen ? t('shijiu.incorrect') : t('shijiu.timedOut') }}
          </span>
        </header>
        <template v-if="entry.question.optionsMedia">
          <AnswerReview :options="entry.question.options" :options-media="entry.question.optionsMedia" :answer="entry.question.answer" :chosen="entry.chosen" />
        </template>
        <template v-else>
          <p v-if="entry.chosen && entry.chosen !== entry.question.answer" class="muted">{{ t('shijiu.yourAnswer', { name: entry.chosen }) }}</p>
          <p v-if="entry.switchedClue" class="meta">{{ t('shijiu.openingClue') }}</p>
          <GalleryMedia class="result-clue" :media="entry.question.media" :label="t('shijiu.openingClue')" thumbnail />
          <div v-if="entry.switchedClue" class="result-credit">
            <p class="meta">{{ t('shijiu.selectedClue', { label: evidenceLabel(entry.switchedClue) }) }}</p>
            <AttributionLine :media="entry.switchedClue.media" compact />
          </div>
          <template v-if="entry.background.length">
            <p class="muted">{{ t('shijiu.interferenceCredits') }}</p>
            <AttributionLine v-for="media in entry.background" :key="media.url" :media="media" compact />
          </template>
        </template>
        <div v-if="catalogById.has(entry.question.media.speciesId)" class="result-gallery">
          <button type="button" class="disclosure" :aria-expanded="openGallery === itemIndex" @click="toggleGallery(itemIndex)">
            {{ t('gallery.open') }}
          </button>
          <SpeciesGallery
            v-if="openGallery === itemIndex" :bird="catalogById.get(entry.question.media.speciesId)!" show-extras
          />
        </div>
      </li>
    </ol>
  </template>
</template>
