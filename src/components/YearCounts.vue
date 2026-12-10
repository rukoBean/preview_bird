<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { CatalogBird } from '../practice'

defineProps<{ bird: CatalogBird }>()
const { t } = useI18n()
</script>

<template>
  <dl class="year-counts" :aria-label="t('shijiu.records')">
    <div v-for="year in [2024, 2025, 2026]" :key="year"><dt>{{ t('shijiu.year', { year }) }}</dt><dd>{{ bird.years[year] ?? '—' }}</dd></div>
  </dl>
</template>
