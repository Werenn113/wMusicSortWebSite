<!--
  Carte à jouer représentant un morceau.
  
  Props :
  - title : Titre du morceau
  - artist : Artiste du morceau
  - seed : Texte dont dépend le personnage affiché sans pochette
  - src : URL de la pochette
  - tone : Classe Tailwind de la couleur de la carte
  
  Slot :
  - default : Contenu sous l'image (catégories)
-->
<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string;
    artist: string;
    seed: string;
    src?: string;
    tone?: string;
  }>(),
  { src: undefined, tone: "bg-berry-600 text-white" }
);
</script>

<template>
  <article :class="['rounded-3xl border-3 border-ink p-4 sm:p-5', tone]">
    <h3 class="truncate font-display text-xl leading-tight sm:text-2xl">
      {{ title }}
    </h3>
    <p class="mb-3 truncate font-medium">{{ artist }}</p>
    <DeckCover
      :seed="seed"
      :src="src"
      class="rounded-2xl border-3 border-ink"
    />
    <slot />
  </article>
</template>
