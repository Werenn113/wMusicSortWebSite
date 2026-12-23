<!--
  Composant d'affichage des tracks de la playlist sélectionnée.
  
  Consomme l'état global de useSelectedPlaylist.
  
  Props :
  - provider : Service musical de la playlist
  - isLoading : Indique si les tracks se chargent
  - isSorting : Indique si une analyse est en cours
  
  Fonctionnalités :
  - Affichage en liste ou carte par carte
  - Filtre par catégorie, avec le nombre de morceaux de chacune
  - Message d'invite si aucune playlist sélectionnée
  - Modification manuelle du genre (gardée jusqu'au rechargement)
-->
<script setup lang="ts">
defineProps<{
  provider: MusicProvider;
  isLoading: boolean;
  isSorting: boolean;
}>();

const { selectedTracks, selectedPlaylistName } = useSelectedPlaylist();
const { getTrackCategory, getCategoryColor, setManualCategory } =
  useCategoryManager();

const view = ref<"list" | "cards">("list");
const views = [
  { value: "list", label: "Liste", icon: "i-lucide-list" },
  { value: "cards", label: "Cartes", icon: "i-lucide-layers" },
] as const;

/** Catégorie affichée, null pour toutes */
const activePile = ref<string | null>(null);

const sortedTracks = computed(() =>
  selectedTracks.value.map((track) => ({
    track,
    category: getTrackCategory(track.id, track.categories),
  }))
);

const piles = computed(() => {
  const counts = new Map<string, number>();
  for (const { category } of sortedTracks.value) {
    counts.set(category, (counts.get(category) ?? 0) + 1);
  }
  // Rien n'est encore trié
  if ([...counts.keys()].every((name) => name === "")) return [];

  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => Number(!a.name) - Number(!b.name) || b.count - a.count);
});

const visibleTracks = computed(() =>
  activePile.value === null
    ? sortedTracks.value
    : sortedTracks.value.filter(({ category }) => category === activePile.value)
);

// La catégorie affichée peut disparaître : autre playlist, ou dernier morceau déplacé
watch(piles, (newPiles) => {
  if (!newPiles.some(({ name }) => name === activePile.value)) {
    activePile.value = null;
  }
});

const onCategoryChange = (trackId: string, event: Event) => {
  setManualCategory(trackId, (event.target as HTMLSelectElement).value);
};
</script>

<template>
  <section class="panel min-w-0 overflow-hidden" :aria-busy="isLoading || isSorting">
    <div class="flex items-center justify-between gap-3 px-5 py-4">
      <div class="min-w-0">
        <h2 class="truncate font-display text-2xl">
          {{ selectedPlaylistName || "Titres" }}
        </h2>
        <p role="status" class="text-sm text-muted">
          <template v-if="isLoading">Chargement des titres…</template>
          <template v-else-if="isSorting">
            Tri de {{ formatTrackCount(selectedTracks.length) }}…
          </template>
          <template v-else-if="selectedPlaylistName">
            {{ formatTrackCount(selectedTracks.length) }}
          </template>
        </p>
      </div>

      <div
        v-if="selectedTracks.length > 0"
        class="flex shrink-0 rounded-full border-2 border-ink p-0.5"
      >
        <button
          v-for="option in views"
          :key="option.value"
          type="button"
          :aria-pressed="view === option.value"
          :class="[
            'flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3 font-bold sm:px-4',
            view === option.value ? 'bg-content text-page' : 'hover:bg-raised',
          ]"
          @click="view = option.value"
        >
          <UIcon :name="option.icon" class="size-5" />
          <span class="max-sm:sr-only">{{ option.label }}</span>
        </button>
      </div>
    </div>

    <!-- Catégories -->
    <div
      v-if="piles.length > 0"
      class="no-scrollbar flex gap-2 overflow-x-auto px-5 pt-2 pb-4"
    >
      <button
        type="button"
        :aria-pressed="activePile === null"
        :class="[
          'min-h-11 shrink-0 cursor-pointer rounded-xl border-2 border-ink px-4 font-bold',
          activePile === null ? 'bg-content text-page' : 'bg-raised',
        ]"
        @click="activePile = null"
      >
        Tous {{ sortedTracks.length }}
      </button>
      <button
        v-for="pile in piles"
        :key="pile.name"
        type="button"
        :aria-pressed="activePile === pile.name"
        :class="[
          'min-h-11 max-w-60 shrink-0 cursor-pointer truncate rounded-xl border-2 border-ink px-4 font-bold',
          activePile === pile.name
            ? 'bg-content text-page'
            : pile.name
            ? [getCategoryColor(pile.name), 'text-ink']
            : 'bg-raised',
        ]"
        @click="activePile = pile.name"
      >
        {{ pile.name || "Non triés" }} {{ pile.count }}
      </button>
    </div>

    <!-- Chargement -->
    <div v-if="isLoading" class="space-y-3 border-t-2 border-ink p-5" aria-hidden="true">
      <div v-for="row in 5" :key="row" class="flex animate-pulse gap-3">
        <div class="size-12 rounded-lg bg-raised"></div>
        <div class="h-12 flex-1 rounded-lg bg-raised"></div>
      </div>
    </div>

    <!-- Aucune playlist choisie -->
    <div
      v-else-if="!selectedPlaylistName"
      class="flex flex-col items-center gap-6 border-t-2 border-ink bg-pile-sky px-5 dark:bg-berry-800 py-14 text-center"
    >
      <div class="flex" aria-hidden="true">
        <BrandFace
          v-for="(seed, position) in ['empty-2', 'empty-5', 'empty-7']"
          :key="seed"
          :seed="seed"
          :class="[
            'w-24 rounded-2xl border-3 border-ink sm:w-28',
            ['-mr-8 -rotate-12', 'z-10 -translate-y-2', '-ml-8 rotate-12'][position],
          ]"
        />
      </div>
      <p class="text-lg font-bold">Choisis une playlist pour distribuer les cartes</p>
    </div>

    <p
      v-else-if="selectedTracks.length === 0"
      class="border-t-2 border-ink px-5 py-10 text-center"
    >
      Cette playlist est vide.
    </p>

    <DeckTrackDeck
      v-else-if="view === 'cards'"
      :key="activePile ?? 'all'"
      :tracks="visibleTracks"
      :provider="provider"
      class="border-t-2 border-ink"
    />

    <ul v-else class="divide-y divide-raised border-t-2 border-ink">
      <li
        v-for="{ track, category } in visibleTracks"
        :key="track.id"
        class="flex items-center gap-3 px-3 py-2.5 [contain-intrinsic-size:auto_4.25rem] [content-visibility:auto] hover:bg-raised/50 sm:px-5"
      >
        <DeckCover
          :seed="track.id"
          :src="getTrackImage(provider, track.id)"
          class="w-12 shrink-0 rounded-lg border-2 border-ink"
        />
        <div class="min-w-0 flex-1">
          <p class="truncate font-bold">{{ track.name }}</p>
          <p class="truncate text-sm text-muted">
            {{ track.artists.join(", ") }}
          </p>
        </div>
        <!-- Le select natif, transparent, couvre l'étiquette pour garder le menu du système -->
        <div
          v-if="track.categories?.length"
          :class="[
            'relative flex min-h-11 w-28 shrink-0 items-center gap-1 rounded-xl border-2 border-ink pr-2 pl-3 font-semibold has-focus-visible:outline-3 has-focus-visible:outline-(--focus-color) has-focus-visible:outline-offset-2 sm:w-48',
            category ? [getCategoryColor(category), 'text-ink'] : 'bg-raised',
          ]"
        >
          <span class="min-w-0 flex-1 truncate">{{ category || "Aucune" }}</span>
          <UIcon name="i-lucide-chevron-down" class="size-4 shrink-0" />
          <select
            :value="category"
            :aria-label="`Catégorie de ${track.name}`"
            class="absolute inset-0 size-full cursor-pointer opacity-0"
            @change="onCategoryChange(track.id, $event)"
          >
            <option value="">Aucune</option>
            <option
              v-for="option in track.categories"
              :key="option.name"
              :value="option.name"
            >
              {{ option.name
              }}{{ option.confidence ? ` (${option.confidence}%)` : "" }}
            </option>
          </select>
        </div>
      </li>
    </ul>
  </section>
</template>
