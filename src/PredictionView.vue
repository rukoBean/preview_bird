<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'
import { ArrowRight, Check, ChevronLeft, ChevronRight, Download, X } from 'lucide-vue-next'
import BirdInfo from './BirdInfo.vue'
import { catalog } from './practice'
import { exportAbsences, groups, setPrediction, storageError, type Prediction, type PredictionFilter } from './prediction'

defineProps<{ startScreen?: boolean }>()
const { t } = useI18n()
const filters: PredictionFilter[] = ['pending', 'present', 'absent']
const complete = computed(() => groups.value.pending.length === 0)
const count = computed(() => catalog.length - groups.value.pending.length)
const filter = ref<PredictionFilter>(complete.value ? 'absent' : 'pending')
const index = ref(0)
const birds = computed(() => groups.value[filter.value])
const position = computed(() => Math.min(index.value, Math.max(0, birds.value.length - 1)))
const current = computed(() => birds.value[position.value])

function select(next: PredictionFilter) {
  filter.value = next
  index.value = 0
}

function step(delta: number) {
  if (birds.value.length) index.value = (position.value + delta + birds.value.length) % birds.value.length
}

function decide(choice?: Prediction) {
  if (!current.value || choice === filter.value) return
  const previousPosition = position.value
  setPrediction(current.value.id, choice)
  if (filter.value === 'pending' && complete.value) select('absent')
  else index.value = previousPosition % (birds.value.length || 1)
}
</script>

<template>
  <header class="page-heading"><h1>{{ t('prediction.title') }}</h1></header>
  <section v-if="startScreen" class="panel prediction-start">
    <p class="description">{{ t('prediction.rules') }}</p>
    <label class="prediction-progress">
      {{ t('prediction.progress', { count, total: catalog.length }) }}
      <progress :value="count" :max="catalog.length" />
    </label>
    <div class="actions">
      <RouterLink to="/predict" class="primary">
        {{ t(complete ? 'prediction.results' : count ? 'prediction.resume' : 'prediction.start') }}
        <ArrowRight :size="18" aria-hidden="true" />
      </RouterLink>
      <button v-if="complete" class="secondary" :disabled="!groups.absent.length" @click="exportAbsences">
        <Download :size="18" aria-hidden="true" /> {{ t('prediction.export') }}
      </button>
    </div>
  </section>
  <section v-else class="panel study-panel">
    <div class="prediction-filters" role="group" :aria-label="t('prediction.filters')">
      <button v-for="item in filters" :key="item" :aria-pressed="filter === item" @click="select(item)">
        {{ t('prediction.' + item) }} <span>{{ groups[item].length }}</span>
      </button>
    </div>
    <p v-if="complete" class="status" role="status">{{ t('prediction.complete') }}</p>
    <div v-if="filter === 'absent' || complete" class="actions">
      <button class="secondary" :disabled="!groups.absent.length" @click="exportAbsences">
        <Download :size="18" aria-hidden="true" /> {{ t('prediction.export') }}
      </button>
    </div>
    <template v-if="current">
      <div class="prediction-navigation">
        <button :disabled="birds.length < 2" @click="step(-1)">
          <ChevronLeft :size="18" aria-hidden="true" /> {{ t('study.previous') }}
        </button>
        <p class="meta" aria-live="polite">
          <span class="sr-only">{{ current.nameZh }} · </span>{{ t('study.position', { current: position + 1, total: birds.length }) }}
        </p>
        <button :disabled="birds.length < 2" @click="step(1)">
          {{ t('study.next') }} <ChevronRight :size="18" aria-hidden="true" />
        </button>
      </div>
      <div class="prediction-decisions" role="group" :aria-label="current.nameZh">
        <button class="prediction-choice present" :aria-pressed="filter === 'present'" @click="decide('present')"><Check :size="18" aria-hidden="true" />{{ t('prediction.yes') }}</button>
        <button class="prediction-choice absent" :aria-pressed="filter === 'absent'" @click="decide('absent')"><X :size="18" aria-hidden="true" />{{ t('prediction.no') }}</button>
        <button class="prediction-undo" v-if="filter !== 'pending'" @click="decide()">{{ t('prediction.undo') }}</button>
      </div>
      <BirdInfo :key="current.id" :bird="current" records-first show-media show-extras />
    </template>
    <p v-else class="status" role="status">{{ t('prediction.empty.' + filter) }}</p>
  </section>
  <p v-if="storageError" class="status" role="alert">{{ t('prediction.storageError') }}</p>
</template>
