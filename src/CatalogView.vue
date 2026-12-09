<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowLeft, Search } from 'lucide-vue-next'
import { catalog, catalogById } from './practice'
import BirdInfo from './BirdInfo.vue'

const props = defineProps<{ id?: string }>()
const bird = computed(() => props.id ? catalogById.get(props.id) : undefined)
const search = ref('')
const matches = computed(() => {
  const query = search.value.trim().toLowerCase()
  return catalog.filter((entry) =>
    [entry.nameZh, entry.nameSci, entry.family, ...entry.csvNames].some((name) => name.toLowerCase().includes(query)),
  )
})
const years = [2024, 2025, 2026]
const { t } = useI18n()
</script>

<template>
  <template v-if="id">
    <div class="spread catalog-links">
      <RouterLink class="back" to="/catalog"><ArrowLeft :size="16" aria-hidden="true" /> {{ t('shijiu.catalog') }}</RouterLink>
      <RouterLink class="secondary" to="/study">{{ t('shijiu.study') }}</RouterLink>
    </div>
    <div class="panel">
      <BirdInfo v-if="bird" :bird="bird" show-media />
      <h1 v-else>{{ t('shijiu.speciesMissing') }}</h1>
    </div>
  </template>
  <template v-else>
    <header class="page-heading spread">
      <h1>{{ t('shijiu.speciesCatalog') }}</h1>
      <RouterLink class="secondary" to="/study">{{ t('shijiu.study') }}</RouterLink>
    </header>
    <section class="panel catalog-panel">
      <label class="search">
        <Search :size="18" aria-hidden="true" />
        <input v-model="search" type="search" :aria-label="t('shijiu.search')" :placeholder="t('shijiu.search')" />
      </label>
      <p class="meta">{{ t('shijiu.searchCount', { count: matches.length, total: catalog.length }) }}</p>
      <table :aria-label="t('shijiu.yearTable')">
        <thead><tr><th scope="col">{{ t('shijiu.species') }}</th><th v-for="year in years" :key="year" scope="col">{{ year }}</th></tr></thead>
        <tbody>
          <tr v-for="entry in matches" :key="entry.id">
            <th scope="row"><RouterLink :to="`/species/${entry.id}`">{{ entry.nameZh }}</RouterLink></th>
            <td v-for="year in years" :key="year">{{ entry.years[year] ?? '—' }}</td>
          </tr>
        </tbody>
      </table>
      <p v-if="!matches.length" class="status">{{ t('shijiu.emptySearch') }}</p>
    </section>
  </template>
</template>
