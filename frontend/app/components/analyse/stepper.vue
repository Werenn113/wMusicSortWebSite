<!--
  Fil des étapes du tri. Sur mobile, seule l'étape affichée montre son nom.
  
  Props :
  - steps : Nom de chaque étape
  - current : Numéro de l'étape affichée, à partir de 1
  - reachable : Numéro de la dernière étape accessible
  
  Events :
  - go : Émis avec le numéro de l'étape choisie
-->
<script setup lang="ts">
defineProps<{
  steps: string[];
  current: number;
  reachable: number;
}>();

const emit = defineEmits<{
  go: [step: number];
}>();
</script>

<template>
  <nav aria-label="Étapes du tri">
    <ol class="flex gap-2">
      <li v-for="(label, position) in steps" :key="label" :class="['min-w-0 sm:flex-1', position + 1 === current ? 'flex-2' : 'flex-1']">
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
            class="flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-current text-sm tabular-nums"
          >
            {{ position + 1 }}
          </span>
          <span :class="['truncate', position + 1 === current ? '' : 'max-sm:sr-only']">{{ label }}</span>
        </button>
      </li>
    </ol>
  </nav>
</template>
