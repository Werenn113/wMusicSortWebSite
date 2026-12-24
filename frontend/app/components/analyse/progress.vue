<!--
  Écran d'attente pendant que les titres sont triés, ou rangés dans des playlists.
  
  Props :
  - done : Nombre de titres déjà traités
  - total : Nombre de titres à traiter
  - label : Nom de la progression, lu par les lecteurs d'écran
  - hint : Explication affichée sous la barre
  
  Events :
  - stop : Émis pour arrêter
-->
<script setup lang="ts">
const props = defineProps<{
  done: number;
  total: number;
  label: string;
  hint: string;
}>();

const emit = defineEmits<{
  stop: [];
}>();

const percent = computed(() =>
  props.total === 0 ? 0 : Math.round((props.done / props.total) * 100)
);
</script>

<template>
  <section class="panel px-5 py-12 text-center sm:py-16">
    <div class="flex justify-center" aria-hidden="true">
      <BrandFace
        v-for="(seed, position) in ['stack-2', 'stack-9', 'stack-4']"
        :key="seed"
        :seed="seed"
        :class="[
          'w-24 animate-bounce rounded-2xl border-3 border-ink sm:w-28',
          ['-mr-4', 'z-10 [animation-delay:150ms]', '-ml-4 [animation-delay:300ms]'][position],
        ]"
      />
    </div>
    <p role="status" class="mt-8 font-display text-2xl">
      {{ done }} sur {{ formatTrackCount(total) }}
    </p>
    <div
      role="progressbar"
      :aria-label="label"
      :aria-valuenow="percent"
      aria-valuemin="0"
      aria-valuemax="100"
      class="mx-auto mt-4 h-5 max-w-md overflow-hidden rounded-full border-2 border-ink bg-page"
    >
      <div
        class="h-full bg-pile-yellow transition-[width] duration-500"
        :style="{ width: `${Math.max(percent, 4)}%` }"
      ></div>
    </div>
    <p class="mx-auto mt-4 mb-6 max-w-md text-muted">
      {{ hint }}
    </p>
    <BrandButton tone="plain" @click="emit('stop')">Arrêter</BrandButton>
  </section>
</template>
