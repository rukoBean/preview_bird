<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ZoomIn } from 'lucide-vue-next'
import type { MediaAsset } from '@/types'
import AttributionLine from './AttributionLine.vue'
import MediaRecording from './MediaRecording.vue'
import PhotoDialog from './PhotoDialog.vue'

defineProps<{ media: MediaAsset; label: string; thumbnail?: boolean }>()
const { t } = useI18n()
const zoom = ref<InstanceType<typeof PhotoDialog> | null>(null)
const failed = ref(false)
</script>

<template>
  <figure class="gallery-media">
    <template v-if="media.type === 'image'">
      <button
        v-if="!failed" class="gallery-photo" type="button" aria-haspopup="dialog"
        :aria-label="t('gallery.zoom', { label })" @click="zoom?.show(media, label)"
      >
        <img :src="(thumbnail && media.thumbUrl) || media.url" :alt="label" :loading="thumbnail ? 'lazy' : 'eager'" @error="failed = true" />
        <span aria-hidden="true"><ZoomIn :size="18" /></span>
      </button>
      <PhotoDialog ref="zoom" />
    </template>
    <MediaRecording v-else :url="media.url" :label="label" @error="failed = true" />
    <p v-if="failed" class="status" role="status">{{ t('shijiu.mediaFailed') }}</p>
    <figcaption><AttributionLine :media="media" compact /></figcaption>
  </figure>
</template>
