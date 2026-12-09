<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import SpeciesGallery from '@/components/SpeciesGallery.vue'
import type { CatalogBird } from './practice'

defineProps<{ bird: CatalogBird; showMedia?: boolean; showExtras?: boolean }>()

const years = [2024, 2025, 2026]
const migrations = new Set(['resident', 'summer', 'winter', 'passage', 'migrant', 'vagrant'])
const { t } = useI18n()
</script>

<template>
  <section class="bird-info">
    <header>
      <h2>{{ bird.nameZh }}</h2>
      <p class="taxonomy"><i>{{ bird.nameSci }}</i> · {{ bird.family }}</p>
    </header>
    <SpeciesGallery v-if="showMedia" :key="bird.id" :bird="bird" :show-extras="showExtras" />
    <p v-if="bird.description" class="description">{{ bird.description }}</p>
    <dl v-if="bird.habitat || bird.habits || bird.migration" class="facts">
      <template v-if="bird.habitat"><dt>{{ t('shijiu.habitat') }}</dt><dd>{{ bird.habitat }}</dd></template>
      <template v-if="bird.habits"><dt>{{ t('shijiu.habits') }}</dt><dd>{{ bird.habits }}</dd></template>
      <template v-if="bird.migration && migrations.has(bird.migration)">
        <dt>{{ t('shijiu.migration') }}</dt><dd>{{ t(`shijiu.migrations.${bird.migration}`) }}</dd>
      </template>
    </dl>
    <dl class="year-counts" :aria-label="t('shijiu.records')">
      <div v-for="year in years" :key="year"><dt>{{ t('shijiu.year', { year }) }}</dt><dd>{{ bird.years[year] ?? '—' }}</dd></div>
    </dl>
  </section>
</template>
