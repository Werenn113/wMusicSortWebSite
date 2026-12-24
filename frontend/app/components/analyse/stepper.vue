<!--
  Fil des trois étapes du tri : playlist, catégories, résultat.
  
  Props :
  - current : Numéro de l'étape affichée (1 à 3)
  - reachable : Numéro de la dernière étape accessible
  
  Events :
  - go : Émis avec le numéro de l'étape choisie
-->
<script setup lang="ts">
defineProps<{
  current: number;
  reachable: number;
}>();

const emit = defineEmits<{
  go: [step: number];
}>();

const steps = ["Playlist", "Catégories", "Résultat"];
</script>

<template>
  <nav aria-label="Étapes du tri">
    <ol class="flex gap-2">
      <li v-for="(label, position) in steps" :key="label" class="min-w-0 flex-1">
        <button
          type="button"
          :disabled="position + 1 > reachable"
          :aria-current="position + 1 === current ? 'step' : undefined"
          :class="[
            'flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 px-2 font-bold transition-colors disabled:cursor-not-allowed max-sm:text-sm sm:justify-start sm:px-3',
            position + 1 === current
              ? 'border-ink bg-pile-yellow text-ink'
              : position + 1 > reachable
              ? 'border-plum-300 text-muted dark:border-raised'
              : 'border-ink bg-panel hover:bg-raised',
          ]"
          @click="emit('go', position + 1)"
        >
          <span
            class="flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-current text-sm tabular-nums max-sm:hidden"
          >
            {{ position + 1 }}
          </span>
          <span class="truncate">{{ label }}</span>
        </button>
      </li>
    </ol>
  </nav>
</template>
