<!--
  Logo et nom de l'application, avec un lien vers l'accueil.
  
  Props :
  - title : Nom affiché à côté du logo
-->
<script setup lang="ts">
defineProps<{
  title: string;
}>();
</script>

<template>
  <NuxtLink to="/" class="group flex shrink-0 items-center gap-2">
    <BrandLogo
      class="size-10 transition-transform group-hover:-rotate-12 sm:size-11"
    />
    <span class="font-display text-xl max-[419px]:sr-only sm:text-2xl">{{
      title
    }}</span>
  </NuxtLink>
</template>
