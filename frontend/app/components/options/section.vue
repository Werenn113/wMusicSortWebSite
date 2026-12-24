<!--
  Bloc de la page d'options.
  
  Props :
  - title : Titre du bloc
  - description : Phrase sous le titre
-->
<script setup lang="ts">
defineProps<{
  title: string;
  description?: string;
}>();
</script>

<template>
  <section class="panel p-5 sm:p-7">
    <h2 class="font-display text-2xl">{{ title }}</h2>
    <p v-if="description" class="mt-1 text-muted">{{ description }}</p>
    <div class="mt-5"><slot /></div>
  </section>
</template>
