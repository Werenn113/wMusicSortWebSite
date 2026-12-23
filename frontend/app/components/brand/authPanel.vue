<!--
  Mise en page commune aux pages de connexion et d'inscription.
  
  Props :
  - title : Titre de la page
  - description : Phrase sous le titre
  
  Slots :
  - default : Formulaire
  - footer : Lien vers l'autre page
-->
<script setup lang="ts">
defineProps<{
  title: string;
  description: string;
}>();
</script>

<template>
  <div class="grid flex-1 lg:grid-cols-2">
    <div class="flex items-center justify-center px-4 py-10 sm:px-6 sm:py-16">
      <div class="w-full max-w-md">
        <h1 class="font-display text-5xl leading-none">{{ title }}</h1>
        <p class="mt-3 text-lg">{{ description }}</p>
        <div class="panel mt-8 p-5 sm:p-7">
          <slot />
        </div>
        <p class="mt-6"><slot name="footer" /></p>
      </div>
    </div>

    <!-- Éventail de cartes, sur grand écran seulement -->
    <div
      class="relative hidden overflow-hidden border-l-2 border-ink bg-berry-600 dark:bg-berry-700 lg:block"
      aria-hidden="true"
    >
      <div
        v-for="(card, position) in [
          { seed: 'auth-3', style: 'left-[6%] top-[10%] -rotate-12 bg-pile-yellow' },
          { seed: 'auth-8', style: 'left-[48%] top-[4%] rotate-8 bg-pile-sky' },
          { seed: 'auth-1', style: 'left-[24%] top-[42%] -rotate-3 bg-pile-pink' },
          { seed: 'auth-6', style: 'left-[62%] top-[52%] rotate-14 bg-pile-lime' },
        ]"
        :key="position"
        :class="[
          'absolute w-60 rounded-3xl border-3 border-ink p-4 pb-16',
          card.style,
        ]"
      >
        <BrandFace
          :seed="card.seed"
          class="w-full rounded-2xl border-3 border-ink"
        />
      </div>
    </div>
  </div>
</template>
