<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { Binoculars } from 'lucide-vue-next'
import { RouterLink, RouterView } from 'vue-router'
const { t } = useI18n()
</script>

<template>
  <header class="site-header">
    <div class="header-inner">
      <RouterLink to="/" class="brand">
        <span class="brand-icon"><Binoculars :size="22" aria-hidden="true" /></span>
        {{ t('shijiu.place') }}
      </RouterLink>
      <nav :aria-label="t('shijiu.navigation')">
        <RouterLink to="/" :class="{ 'router-link-active': $route.path === '/predict' }">{{ t('prediction.mode') }}</RouterLink>
        <RouterLink to="/quiz/image">{{ t('shijiu.image') }}</RouterLink>
        <RouterLink to="/quiz/audio">{{ t('shijiu.audio') }}</RouterLink>
        <RouterLink to="/study">{{ t('shijiu.study') }}</RouterLink>
        <RouterLink to="/catalog">{{ t('shijiu.catalog') }}</RouterLink>
        <RouterLink to="/profile">{{ t('shijiu.wrongBook') }}</RouterLink>
      </nav>
    </div>
  </header>
  <main class="site-main">
    <RouterView :key="$route.fullPath" />
  </main>
</template>
