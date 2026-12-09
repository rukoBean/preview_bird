<script setup lang="ts">
import { nextTick, ref, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { X } from 'lucide-vue-next'
import type { MediaAsset } from '@/types'
import AttributionLine from './AttributionLine.vue'

const { t } = useI18n()
const dialog = ref<HTMLDialogElement | null>(null)
const photo = shallowRef<{ media: MediaAsset; label: string; showCredit: boolean } | null>(null)
const failed = ref(false)

async function show(media: MediaAsset, label: string, showCredit = true) {
  failed.value = false
  photo.value = { media, label, showCredit }
  await nextTick()
  if (dialog.value && !dialog.value.open) dialog.value.showModal()
}

function clearPhoto() {
  if (!dialog.value?.open) photo.value = null
}

defineExpose({ show })
</script>

<template>
  <dialog ref="dialog" class="photo-dialog" :aria-label="photo?.label" @click.self="dialog?.close()" @close="clearPhoto">
    <div v-if="photo" class="photo-dialog-content">
      <img v-if="!failed" :src="photo.media.xlUrl || photo.media.url" :alt="photo.label" @error="failed = true" />
      <p v-else role="status">{{ t('shijiu.mediaFailed') }}</p>
      <AttributionLine v-if="photo.showCredit" :media="photo.media" compact />
    </div>
    <button class="photo-dialog-close" type="button" autofocus :aria-label="t('gallery.close')" @click="dialog?.close()">
      <X :size="22" aria-hidden="true" />
    </button>
  </dialog>
</template>
