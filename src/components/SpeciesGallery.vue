<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ChevronDown } from 'lucide-vue-next'
import type { BankSpecies } from '@/core/bank'
import GalleryMedia from './GalleryMedia.vue'

defineProps<{ bird: BankSpecies; showExtras?: boolean }>()
const { t } = useI18n()
const photosOpen = ref(false)
const recordingsOpen = ref(false)
</script>

<template>
  <div v-if="bird.images.length || bird.audios.length" class="species-gallery">
    <GalleryMedia v-if="bird.images[0]" :media="bird.images[0]" :label="`${bird.nameZh} · ${t('gallery.image', { count: 1 })}`" />
    <GalleryMedia v-if="bird.audios[0]" :media="bird.audios[0]" :label="`${bird.nameZh} · ${t('gallery.audio', { count: 1 })}`" />
    <template v-if="showExtras">
      <div v-if="bird.images.length > 1">
        <button type="button" class="disclosure" :aria-expanded="photosOpen" @click="photosOpen = !photosOpen">
          <ChevronDown :size="17" aria-hidden="true" /> {{ t('gallery.moreImages', { count: bird.images.length - 1 }) }}
        </button>
        <div v-if="photosOpen" class="gallery-grid">
          <GalleryMedia
            v-for="(media, i) in bird.images.slice(1)" :key="media.url" :media="media"
            :label="`${bird.nameZh} · ${t('gallery.image', { count: i + 2 })}`" thumbnail
          />
        </div>
      </div>
      <div v-if="bird.audios.length > 1">
        <button type="button" class="disclosure" :aria-expanded="recordingsOpen" @click="recordingsOpen = !recordingsOpen">
          <ChevronDown :size="17" aria-hidden="true" /> {{ t('gallery.moreAudios', { count: bird.audios.length - 1 }) }}
        </button>
        <div v-if="recordingsOpen" class="gallery-grid">
          <GalleryMedia
            v-for="(media, i) in bird.audios.slice(1)" :key="media.url" :media="media"
            :label="`${bird.nameZh} · ${t('gallery.audio', { count: i + 2 })}`"
          />
        </div>
      </div>
    </template>
  </div>
</template>
