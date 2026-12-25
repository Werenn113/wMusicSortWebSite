<!--
  Deuxième étape du tri : création des catégories.
  
  Props :
  - playlist : Playlist choisie
  - isLoading : Indique si ses titres se chargent
  - hasFailed : Indique si ses titres n'ont pas pu être chargés
  - isSorting : Indique si une analyse est en cours
  - isUpToDate : Indique si le résultat correspond déjà à ces catégories
  
  Events :
  - start : Émis pour lancer le tri
  - result : Émis pour revoir le tri en cours ou terminé
  - change : Émis pour choisir une autre playlist
  - retry : Émis pour recharger les titres
  
  Fonctionnalités :
  - Ajout de catégories à la main ou depuis les suggestions
  - Rappel de la playlist choisie, avec la liste de ses titres
  - Bouton de lancement toujours visible sur mobile, qui indique ce qui manque
-->
<script setup lang="ts">
const props = defineProps<{
  playlist: Playlist;
  isLoading: boolean;
  hasFailed: boolean;
  isSorting: boolean;
  isUpToDate: boolean;
}>();

const emit = defineEmits<{
  start: [];
  result: [];
  change: [];
  retry: [];
}>();

/** Avec une seule catégorie, tous les titres iraient dedans */
const MIN_CATEGORIES = 2;

const SUGGESTIONS = [
  { title: "Genres", names: ["Rap", "Pop", "Rock", "Électro", "Jazz", "Classique"] },
  { title: "Moments", names: ["Soirée", "Calme", "Sport", "Route", "Concentration"] },
];

const { categories, addCategory, removeCategory } = useCategoryManager();
const { selectedTracks } = useSelectedPlaylist();

const input = useTemplateRef("input");

const suggestions = computed(() => {
  const existing = categories.value.map((c) => stringNormalize(c.name));
  return SUGGESTIONS.map(({ title, names }) => ({
    title,
    names: names.filter((name) => !existing.includes(stringNormalize(name))),
  })).filter(({ names }) => names.length > 0);
});

const isEmpty = computed(
  () => !props.isLoading && !props.hasFailed && selectedTracks.value.length === 0
);

const missingStep = computed(() => {
  if (props.isLoading) return "Chargement des titres…";
  if (props.hasFailed || isEmpty.value) return "Choisis une autre playlist pour continuer.";

  const count = categories.value.length + (input.value?.hasPendingName ? 1 : 0);
  const missing = MIN_CATEGORIES - count;
  if (missing <= 0) return "";
  return missing === 1
    ? "Ajoute encore une catégorie."
    : `Ajoute au moins ${MIN_CATEGORIES} catégories.`;
});

const start = () => {
  if (input.value?.hasPendingName) {
    input.value.addCategory();
    // Le nom existe déjà : l'erreur s'affiche sous le champ
    if (input.value.hasPendingName) return;
  }
  emit("start");
};
</script>

<template>
  <section aria-label="Catégories" class="panel">
    <!-- Playlist choisie -->
    <div class="border-b-2 border-ink p-4 sm:px-6">
      <div class="flex items-center gap-3">
        <DeckCover
          :seed="playlist.id"
          :src="playlist.image[0]"
          class="w-14 shrink-0 rounded-xl border-2 border-ink"
        />
        <div class="min-w-0 flex-1">
          <p class="truncate font-bold">{{ playlist.name }}</p>
          <p role="status" class="text-sm text-muted">
            {{
              isLoading
                ? "Chargement des titres…"
                : hasFailed
                ? "Titres non chargés"
                : formatTrackCount(selectedTracks.length)
            }}
          </p>
        </div>
        <BrandButton tone="plain" @click="emit('change')">Changer</BrandButton>
      </div>

      <div v-if="hasFailed" role="alert" class="mt-4 flex flex-wrap items-center gap-3">
        <p class="font-semibold">Les titres n’ont pas pu être chargés.</p>
        <BrandButton tone="plain" icon="i-lucide-rotate-cw" @click="emit('retry')">
          Réessayer
        </BrandButton>
      </div>
      <p v-else-if="isEmpty" class="mt-4 font-semibold">
        Cette playlist n’a aucun titre à trier.
      </p>
      <details v-else-if="selectedTracks.length > 0" class="mt-2">
        <summary class="w-fit cursor-pointer py-2 text-sm font-semibold hover:underline">
          Voir les titres
        </summary>
        <ul class="max-h-64 overflow-y-auto rounded-xl bg-page px-4 py-2 text-sm">
          <li v-for="track in selectedTracks" :key="track.id" class="truncate py-1">
            <span class="font-semibold">{{ track.name }}</span>
            <span class="text-muted"> · {{ track.artists.join(", ") }}</span>
          </li>
        </ul>
      </details>
    </div>

    <div class="space-y-6 p-4 sm:p-6">
      <div class="space-y-4">
        <AnalyseCategoryInput
          ref="input"
          :categories="categories"
          @add="addCategory"
        />
        <AnalyseCategoryButton
          :categories="categories"
          @remove="removeCategory"
        />
      </div>

      <div v-for="group in suggestions" :key="group.title">
        <h2 class="mb-2 text-sm font-semibold text-muted">{{ group.title }}</h2>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="name in group.names"
            :key="name"
            type="button"
            :aria-label="`Ajouter ${name}`"
            class="flex min-h-11 cursor-pointer items-center gap-1 rounded-xl border-2 border-dashed border-plum-400 px-3 font-semibold hover:bg-raised"
            @click="addCategory(name)"
          >
            <UIcon name="i-lucide-plus" class="size-4" />
            {{ name }}
          </button>
        </div>
      </div>
    </div>

    <div
      class="sticky bottom-0 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-b-[1.375rem] border-t-2 border-ink bg-panel p-4 sm:px-6"
    >
      <BrandButton
        v-if="isSorting || (isUpToDate && !input?.hasPendingName)"
        size="lg"
        class="max-sm:w-full"
        @click="emit('result')"
      >
        {{ isSorting ? "Voir le tri en cours" : "Voir le résultat" }}
      </BrandButton>
      <BrandButton
        v-else
        size="lg"
        :disabled="missingStep !== ''"
        class="max-sm:w-full"
        @click="start"
      >
        Lancer le tri
      </BrandButton>
      <p
        v-if="missingStep && !isSorting"
        role="status"
        class="text-muted max-sm:w-full max-sm:text-center"
      >
        {{ missingStep }}
      </p>
    </div>
  </section>
</template>
