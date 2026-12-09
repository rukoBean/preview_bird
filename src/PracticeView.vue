<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ArrowRight, AudioLines, Image as ImageIcon } from 'lucide-vue-next'
import { TIERS } from '@/core/difficulty'
import type { MediaType, Question, Tier } from '@/types'
import { answerPool, makeRound, type PracticeMode } from './practice'
import QuizRound from './QuizRound.vue'

const props = defineProps<{ initialType?: MediaType }>()
const route = useRoute()
const { t } = useI18n()
const levels = [1, 2, 3, 4, 5, 6] as const
const type = ref<MediaType>(props.initialType ?? 'image')
const mode = ref<PracticeMode>(route.query.mode === 'review' ? 'review' : 'quiz')
const tier = ref<Tier>(1)
const initialLimit = answerPool(type.value, mode.value).length
const length = ref<number | ''>(Math.min(10, initialLimit || 10))
const pending = ref(false)
const error = ref(false)
const questions = shallowRef<Question[]>([])
const limit = computed(() => answerPool(type.value, mode.value).length)
const count = computed(() => typeof length.value === 'number' && Number.isInteger(length.value) ? length.value : 0)
const valid = computed(() => count.value >= 1 && count.value <= limit.value)

function pickMode(next: PracticeMode) {
  mode.value = next
  if (count.value > limit.value && limit.value) length.value = limit.value
}

async function start() {
  if (!valid.value || pending.value) return
  pending.value = true
  error.value = false
  try {
    questions.value = await makeRound(type.value, tier.value, mode.value, count.value)
    error.value = questions.value.length === 0
  } catch (cause) {
    console.error(cause)
    error.value = true
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <QuizRound v-if="questions.length" :questions="questions" :mode="mode" @close="questions = []" />
  <template v-else>
    <header class="page-heading">
      <h1>{{ t('shijiu.title') }}</h1>
    </header>
    <form class="panel setup" @submit.prevent="start">
      <fieldset :disabled="pending">
        <legend>{{ t('shijiu.mode') }}</legend>
        <div class="segments">
          <button type="button" :aria-pressed="mode === 'quiz'" @click="pickMode('quiz')">{{ t('shijiu.quiz') }}</button>
          <button type="button" :aria-pressed="mode === 'untimed'" @click="pickMode('untimed')">{{ t('shijiu.untimed') }}</button>
          <button type="button" :aria-pressed="mode === 'review'" @click="pickMode('review')">{{ t('shijiu.review') }}</button>
        </div>
      </fieldset>
      <fieldset :disabled="pending">
        <legend>{{ t('shijiu.format') }}</legend>
        <div class="segments media-select">
          <button type="button" :aria-pressed="type === 'image'" @click="type = 'image'">
            <ImageIcon :size="19" aria-hidden="true" /> {{ t('shijiu.image') }}
          </button>
          <button type="button" :aria-pressed="type === 'audio'" @click="type = 'audio'">
            <AudioLines :size="19" aria-hidden="true" /> {{ t('shijiu.audio') }}
          </button>
        </div>
      </fieldset>
      <fieldset :disabled="pending">
        <legend>{{ t('shijiu.level') }}</legend>
        <div class="segments levels">
          <button v-for="level in levels" :key="level" type="button" :aria-pressed="level === tier" @click="tier = level">
            {{ t(TIERS[level].labelKey) }}
          </button>
        </div>
      </fieldset>
      <fieldset :disabled="pending || !limit">
        <legend>{{ t('shijiu.length') }}</legend>
        <div class="segments length">
          <button v-for="preset in [10, 25]" :key="preset" type="button" :disabled="preset > limit" :aria-pressed="preset === length" @click="length = preset">
            {{ t('shijiu.preset', { count: preset }) }}
          </button>
          <label>
            {{ t('shijiu.custom') }}
            <input v-model.number="length" :aria-label="t('shijiu.custom')" type="number" inputmode="numeric" min="1" :max="limit" step="1" required />
          </label>
        </div>
      </fieldset>
      <p v-if="!limit" class="status" role="status">{{ t('shijiu.emptyReview') }}</p>
      <p v-else-if="!valid" class="status" role="status">{{ t('shijiu.invalidLength', { limit }) }}</p>
      <p v-else-if="error" class="status" role="alert">{{ t('shijiu.error') }}</p>
      <div class="actions">
        <button class="primary" type="submit" :disabled="!valid || pending">
          {{ t(pending ? 'shijiu.preparing' : mode === 'untimed' ? 'shijiu.startUntimed' : mode === 'review' ? 'shijiu.startReview' : 'shijiu.startQuiz') }}
          <ArrowRight :size="18" aria-hidden="true" />
        </button>
        <RouterLink class="secondary" to="/study">{{ t('shijiu.study') }}</RouterLink>
      </div>
    </form>
  </template>
</template>
