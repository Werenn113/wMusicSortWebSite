<!--
  Image carrée d'un morceau ou d'une playlist.
  
  Affiche un personnage dessiné quand il n'y a pas d'image ou qu'elle ne charge pas.
  
  Props :
  - seed : Texte dont dépend le personnage
  - src : URL de l'image
-->
<script setup lang="ts">
const props = defineProps<{
  seed: string;
  src?: string;
}>();

const hasFailed = ref(false);

watch(
  () => props.src,
  () => {
    hasFailed.value = false;
  }
);
</script>

<template>
  <div class="aspect-square overflow-hidden bg-page">
    <img
      v-if="src && !hasFailed"
      :src="src"
      alt=""
      loading="lazy"
      class="size-full object-cover"
      @error="hasFailed = true"
    />
    <BrandFace v-else :seed="seed" class="size-full" />
  </div>
</template>
