<!--
  Table de tri, commune à tous les services musicaux.
  
  Sur grand écran : playlists à gauche, catégories et morceaux à droite.
  Sur mobile : les mêmes étapes l'une sous l'autre.
  
  Props :
  - provider : Service musical dont on lit les playlists
  - title : Nom du service affiché dans le titre
-->
<script setup lang="ts">
defineProps<{
  provider: MusicProvider;
  title: string;
}>();

const isPlaylistLoading = ref(false);
const { isLoading, startAnalysis } = useStartAnalysis();
</script>

<template>
  <div class="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
    <NuxtLink
      to="/dashboard"
      class="inline-flex min-h-11 items-center gap-1 font-semibold hover:underline"
    >
      <UIcon name="i-lucide-arrow-left" class="size-4" />
      Tableau de bord
    </NuxtLink>
    <h1 class="mb-6 font-display text-4xl leading-none sm:text-5xl">
      Trier {{ title }}
    </h1>

    <div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <AnalysePlaylistViewer
        v-model:loading="isPlaylistLoading"
        :provider="provider"
        class="lg:sticky lg:top-21"
      />
      <div class="grid min-w-0 grid-cols-1 gap-5">
        <AnalyseCategoryManager
          :is-sorting="isLoading"
          @start="startAnalysis"
        />
        <AnalyseTracksViewer
          :provider="provider"
          :is-loading="isPlaylistLoading"
          :is-sorting="isLoading"
        />
      </div>
    </div>
  </div>
</template>
