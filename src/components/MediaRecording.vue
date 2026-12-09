<script lang="ts">
let activeRecording: HTMLAudioElement | undefined

export function pauseRecording() {
  activeRecording?.pause()
  activeRecording = undefined
}
</script>

<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

defineProps<{ url: string; label: string }>()
const emit = defineEmits<{ playing: []; error: [] }>()
const player = ref<HTMLAudioElement | null>(null)

function startPlayback() {
  if (!player.value || player.value.paused || activeRecording === player.value) return
  pauseRecording()
  activeRecording = player.value
}

function stopPlayback() {
  player.value?.pause()
  if (activeRecording === player.value) activeRecording = undefined
}

onBeforeUnmount(stopPlayback)
defineExpose({ stopPlayback })
</script>

<template>
  <audio
    ref="player" controls crossorigin="anonymous" preload="none"
    :src="url" :aria-label="label"
    @play="startPlayback" @playing="emit('playing')" @error="emit('error')"
  />
</template>
