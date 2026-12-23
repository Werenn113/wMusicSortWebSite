<!--
  Composant orchestrateur de gestion des catégories musicales.
  
  Combine l'input de création, les suggestions et l'affichage des catégories.
  Utilise useCategoryManager pour gérer l'état global des catégories.
  
  Props :
  - isSorting : Indique si une analyse est en cours
  
  Events :
  - start : Émis lors du clic sur "Lancer le tri"
  
  Fonctionnalités :
  - Ajout de nouvelles catégories avec validation ou depuis les suggestions
  - Suppression de catégories
  - Bouton "Lancer le tri" pour lancer l'analyse, qui indique ce qui manque
-->
<script setup lang="ts">
defineProps<{
  isSorting: boolean;
}>();

const emit = defineEmits<{
  start: [];
}>();

const SUGGESTIONS = ["Rap", "Pop", "Rock", "Électro", "Jazz", "Classique"];

const { categories, addCategory, removeCategory } = useCategoryManager();
const { selectedTracks } = useSelectedPlaylist();

const suggestions = computed(() => {
  const existing = categories.value.map((c) => stringNormalize(c.name));
  return SUGGESTIONS.filter((name) => !existing.includes(stringNormalize(name)));
});

const missingStep = computed(() => {
  if (selectedTracks.value.length === 0) {
    return categories.value.length === 0
      ? "Choisis une playlist et ajoute une catégorie pour commencer."
      : "Choisis une playlist pour commencer.";
  }
  return categories.value.length === 0 ? "Ajoute une catégorie pour commencer." : "";
});
</script>

<template>
  <section class="panel p-5">
    <h2 class="mb-3 font-display text-2xl">Catégories</h2>

    <div class="space-y-4">
      <AnalyseCategoryInput :categories="categories" @add="addCategory" />

      <AnalyseCategoryButton
        :categories="categories"
        @remove="removeCategory"
      />

      <div v-if="suggestions.length > 0" class="flex flex-wrap gap-2">
        <button
          v-for="name in suggestions"
          :key="name"
          type="button"
          class="flex min-h-11 cursor-pointer items-center gap-1 rounded-xl border-2 border-dashed border-plum-400 px-3 font-semibold hover:bg-raised"
          @click="addCategory(name)"
        >
          <UIcon name="i-lucide-plus" class="size-4" />
          {{ name }}
        </button>
      </div>

      <div class="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
        <BrandButton
          size="lg"
          :loading="isSorting"
          :disabled="missingStep !== ''"
          class="max-sm:w-full"
          @click="emit('start')"
        >
          {{ isSorting ? "Tri en cours…" : "Lancer le tri" }}
        </BrandButton>
        <p v-if="missingStep" class="text-muted max-sm:w-full max-sm:text-center">
          {{ missingStep }}
        </p>
      </div>

      <!-- TODO : remettre le bouton "Add to Spotify" (actif si isFinish) quand la création des playlists existera -->
    </div>
  </section>
</template>
