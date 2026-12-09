<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { Check, ChevronLeft, ChevronRight } from 'lucide-vue-next'
import BirdInfo from './BirdInfo.vue'
import type { CatalogBird } from './practice'
import { masteredBirdIds, studyBirds, toggleMastered } from './study'

const { t } = useI18n()
const filters = ['all', 'unmastered', 'mastered'] as const
type Filter = typeof filters[number]

const filter = ref<Filter>('unmastered')
const index = ref(0)
const filterControls = ref<HTMLElement | null>(null)
const markButton = ref<HTMLButtonElement | null>(null)
const hold = shallowRef<{ bird: CatalogBird; total: number } | null>(null)
let holdTimer: ReturnType<typeof setTimeout> | undefined

const eligible = computed(() => filter.value === 'all' ? studyBirds : studyBirds.filter((bird) =>
  masteredBirdIds.value.has(bird.id) === (filter.value === 'mastered'),
))
const current = computed(() => hold.value?.bird ?? eligible.value[index.value])
const mastered = computed(() => !!current.value && masteredBirdIds.value.has(current.value.id))

function clearHold() {
  clearTimeout(holdTimer)
  hold.value = null
}

function setFilter(next: Filter) {
  if (filter.value === next) return
  clearHold()
  index.value = 0
  filter.value = next
}

function step(delta: number) {
  const count = eligible.value.length
  if (hold.value || count < 2) return
  index.value = (index.value + delta + count) % count
}

function mark() {
  const bird = current.value
  if (!bird) return
  const total = eligible.value.length
  toggleMastered(bird.id)
  clearHold()
  if (eligible.value.includes(bird)) return

  hold.value = { bird, total }
  holdTimer = setTimeout(async () => {
    const restoreFocus = eligible.value.length === 0 && document.activeElement === markButton.value
    index.value %= eligible.value.length || 1
    clearHold()
    if (restoreFocus) {
      await nextTick()
      filterControls.value?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus()
    }
  }, 2000)
}

onBeforeUnmount(clearHold)
</script>

<template>
  <header class="page-heading"><h1>{{ t('shijiu.study') }}</h1></header>
  <section class="panel study-panel">
    <div ref="filterControls" class="segments" role="group" :aria-label="t('study.filters')">
      <button v-for="item in filters" :key="item" type="button" :aria-pressed="filter === item" @click="setFilter(item)">
        {{ t(`study.${item}`) }}
      </button>
    </div>

    <template v-if="current">
      <div class="study-controls">
        <button type="button" class="secondary study-mark" ref="markButton" :aria-pressed="mastered" @click="mark">
          <Check :size="18" aria-hidden="true" /> {{ t('study.mark') }}
        </button>
        <p class="status study-status" role="status">{{ hold ? t(mastered ? 'study.marked' : 'study.unmarked') : '' }}</p>
        <div class="study-navigation">
          <button type="button" class="secondary" :aria-disabled="!!hold || eligible.length < 2" @click="step(-1)">
            <ChevronLeft :size="18" aria-hidden="true" /> {{ t('study.previous') }}
          </button>
          <p class="meta" aria-live="polite">
            <span class="sr-only">{{ current.nameZh }} · </span>
            {{ t('study.position', { current: index + 1, total: hold?.total ?? eligible.length }) }}
          </p>
          <button type="button" class="secondary" :aria-disabled="!!hold || eligible.length < 2" @click="step(1)">
            {{ t('study.next') }} <ChevronRight :size="18" aria-hidden="true" />
          </button>
        </div>
      </div>
      <BirdInfo :key="current.id" :bird="current" show-media show-extras />
    </template>
    <p v-else class="status" role="status">{{ t(`study.empty.${filter}`) }}</p>
  </section>
</template>
