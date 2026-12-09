<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { catalog, wrongBirdIds } from './practice'

const birds = computed(() => {
  const wrong = new Set(wrongBirdIds.value)
  return catalog.filter((bird) => wrong.has(bird.id))
})
const { t } = useI18n()
</script>

<template>
  <header class="page-heading spread"><h1>{{ t('shijiu.wrongBook') }}</h1><p class="meta">{{ t('shijiu.speciesCount', { count: birds.length }) }}</p></header>
  <section class="panel">
    <template v-if="birds.length">
      <div class="actions">
        <RouterLink class="primary" to="/quiz/image?mode=review">{{ t('shijiu.reviewImage') }}</RouterLink>
        <RouterLink class="secondary" to="/quiz/audio?mode=review">{{ t('shijiu.reviewAudio') }}</RouterLink>
      </div>
      <ul class="bird-links">
        <li v-for="bird in birds" :key="bird.id"><RouterLink :to="`/species/${bird.id}`">{{ bird.nameZh }}</RouterLink></li>
      </ul>
    </template>
    <template v-else>
      <p class="status">{{ t('shijiu.noMistakes') }}</p>
      <RouterLink class="primary" to="/">{{ t('shijiu.goToQuiz') }}</RouterLink>
    </template>
  </section>
</template>
