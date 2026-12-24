<!--
  Page affichée quand une adresse n'existe pas ou qu'une erreur empêche l'affichage.
  
  Props :
  - error : Erreur transmise par Nuxt
-->
<script setup lang="ts">
import type { NuxtError } from "#app";

const props = defineProps<{
  error: NuxtError;
}>();

const isNotFound = computed(() => props.error.statusCode === 404);

useHead({
  title: () => (isNotFound.value ? "Page introuvable" : "Erreur"),
});
</script>

<template>
  <UApp>
    <div class="flex min-h-dvh flex-col items-center justify-center px-4 py-10 text-center">
      <BrandFace
        seed="empty-7"
        class="w-36 -rotate-6 rounded-3xl border-3 border-ink"
        aria-hidden="true"
      />
      <h1 class="mt-8 font-display text-4xl leading-none sm:text-5xl">
        {{ isNotFound ? "Cette page n’existe pas" : "Le site a un problème" }}
      </h1>
      <p class="mt-3 mb-7 text-lg text-muted">
        {{
          isNotFound
            ? "Le lien est peut-être ancien ou mal recopié."
            : "Réessaie dans un instant."
        }}
      </p>
      <BrandButton size="lg" @click="clearError({ redirect: '/' })">
        Revenir à l’accueil
      </BrandButton>
    </div>
  </UApp>
</template>
