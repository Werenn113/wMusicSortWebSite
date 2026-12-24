<!--
  Troisième étape du tri : les titres rangés dans leurs catégories.
  
  Consomme l'état global de useSelectedPlaylist.
  
  Props :
  - provider : Service musical de la playlist
  - error : Raison pour laquelle le tri n'a pas abouti, null sinon
  
  Events :
  - retry : Émis pour relancer le tri
  - edit : Émis pour modifier les catégories
  - change : Émis pour choisir une autre playlist
  - create : Émis pour créer les playlists
  
  Fonctionnalités :
  - Affichage en liste ou carte par carte
  - Filtre par catégorie, avec le nombre de morceaux de chacune
  - Filtre "À vérifier" avec les titres sur lesquels l'IA hésite
  - Modification manuelle du genre (gardée jusqu'au rechargement)
-->
<script setup lang="ts">
defineProps<{
  provider: MusicProvider;
  error: AnalysisError | null;
}>();

const emit = defineEmits<{
  retry: [];
  edit: [];
  change: [];
  create: [];
}>();

const { selectedTracks, selectedPlaylistName } = useSelectedPlaylist();
const { getTrackCategory, getCategoryColor, isUncertain, setManualCategory } =
  useCategoryManager();

const view = ref<"list" | "cards">("list");
const views = [
  { value: "list", label: "Liste", icon: "i-lucide-list" },
  { value: "cards", label: "Cartes", icon: "i-lucide-layers" },
] as const;

const ERRORS = {
  busy: "L’IA est surchargée. Réessaie dans quelques minutes.",
  limit: "Tu as atteint la limite de tris pour l’instant. Réessaie plus tard, ce qui est déjà trié est gardé.",
  session: "Ta session a expiré. Reconnecte-toi, puis relance le tri.",
  stopped: "Tu as arrêté le tri.",
  failed: "Le tri s’est interrompu.",
};

/** Catégorie affichée, null pour toutes */
const activePile = ref<string | null>(null);

/** N'affiche que les titres sur lesquels l'IA hésite */
const isChecking = ref(false);

const sortedTracks = computed(() =>
  selectedTracks.value.map((track) => ({
    track,
    category: getTrackCategory(track.id, track.categories),
    confidence: track.categories?.find(
      ({ name }) => name === getTrackCategory(track.id, track.categories)
    )?.confidence,
    isUncertain: isUncertain(track.id, track.categories),
  }))
);

/** Titres que l'IA n'a pas analysés */
const unsortedCount = computed(
  () => selectedTracks.value.filter((track) => !track.categories?.length).length
);
const uncertainCount = computed(
  () => sortedTracks.value.filter((entry) => entry.isUncertain).length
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

const visibleTracks = computed(() => {
  if (isChecking.value) return sortedTracks.value.filter((entry) => entry.isUncertain);
  if (activePile.value === null) return sortedTracks.value;
  return sortedTracks.value.filter(({ category }) => category === activePile.value);
});

const showPile = (name: string | null) => {
  isChecking.value = false;
  activePile.value = name;
};

// La catégorie affichée peut disparaître : autre playlist, ou dernier morceau déplacé
watch(piles, (newPiles) => {
  if (!newPiles.some(({ name }) => name === activePile.value)) {
    activePile.value = null;
  }
});

// Tout est vérifié : retour à la liste complète
watch(uncertainCount, (count) => {
  if (count === 0) isChecking.value = false;
});

const onCategoryChange = (trackId: string, event: Event) => {
  setManualCategory(trackId, (event.target as HTMLSelectElement).value);
};
</script>

<template>
  <div class="space-y-5">
    <!-- Tri incomplet -->
    <div
      v-if="unsortedCount > 0"
      role="alert"
      class="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border-2 border-ink bg-pile-orange p-4 text-ink sm:px-6"
    >
      <p class="min-w-60 flex-1 font-semibold">
        {{ error ? ERRORS[error] : "L’IA a oublié quelques titres." }}
        <span class="block font-normal">
          Pas encore triés : {{ formatTrackCount(unsortedCount)
          }}{{ piles.length > 0 ? ". Les autres sont gardés." : "." }}
        </span>
      </p>
      <BrandButton
        v-if="error === 'session'"
        :to="`/auth/login?redirect=${encodeURIComponent($route.fullPath)}`"
        external
        tone="yellow"
      >
        Me reconnecter
      </BrandButton>
      <BrandButton v-else tone="yellow" icon="i-lucide-rotate-cw" @click="emit('retry')">
        {{ piles.length > 0 ? "Trier le reste" : "Réessayer" }}
      </BrandButton>
    </div>

    <section v-if="piles.length > 0" aria-label="Titres triés" class="panel min-w-0 overflow-hidden">
      <div class="flex items-center justify-between gap-3 p-4 sm:px-6">
        <div class="min-w-0">
          <h2 class="truncate font-display text-2xl">{{ selectedPlaylistName }}</h2>
          <p class="text-sm text-muted">
            {{ formatTrackCount(sortedTracks.length) }}
          </p>
        </div>

        <div class="flex shrink-0 rounded-full border-2 border-ink p-0.5">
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

      <!-- Filtres -->
      <div class="flex flex-wrap gap-2 px-4 pb-4 sm:px-6">
        <button
          type="button"
          :aria-pressed="activePile === null && !isChecking"
          :class="[
            'min-h-11 cursor-pointer rounded-xl border-2 border-ink px-4 font-bold',
            activePile === null && !isChecking ? 'bg-content text-page' : 'bg-raised',
          ]"
          @click="showPile(null)"
        >
          Tous {{ sortedTracks.length }}
        </button>
        <button
          v-for="pile in piles"
          :key="pile.name"
          type="button"
          :aria-pressed="activePile === pile.name && !isChecking"
          :class="[
            'min-h-11 max-w-60 cursor-pointer truncate rounded-xl border-2 border-ink px-4 font-bold',
            activePile === pile.name && !isChecking
              ? 'bg-content text-page'
              : pile.name
              ? [getCategoryColor(pile.name), 'text-ink']
              : 'bg-raised',
          ]"
          @click="showPile(pile.name)"
        >
          {{ pile.name || "Non triés" }} {{ pile.count }}
        </button>
        <button
          v-if="uncertainCount > 0"
          type="button"
          :aria-pressed="isChecking"
          :class="[
            'flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 px-4 font-bold',
            isChecking
              ? 'border-ink bg-content text-page'
              : 'border-dashed border-plum-400 hover:bg-raised',
          ]"
          @click="isChecking = true"
        >
          <UIcon name="i-lucide-circle-help" class="size-5 shrink-0" />
          À vérifier {{ uncertainCount }}
        </button>
      </div>

      <p v-if="isChecking" class="px-4 pb-4 text-muted sm:px-6">
        L’IA hésite sur ces titres. {{
          view === "list"
            ? "Change leur catégorie, ou valide avec la coche."
            : "Touche la bonne catégorie pour passer au suivant."
        }}
      </p>

      <DeckTrackDeck
        v-if="view === 'cards'"
        :key="isChecking ? 'check' : activePile ?? 'all'"
        :tracks="visibleTracks"
        :provider="provider"
        class="border-t-2 border-ink"
      />

      <ul v-else class="divide-y divide-raised border-t-2 border-ink">
        <li
          v-for="{ track, category, confidence, isUncertain: hasDoubt } in visibleTracks"
          :key="track.id"
          class="flex items-center gap-3 px-4 py-2.5 [contain-intrinsic-size:auto_4.25rem] [content-visibility:auto] hover:bg-raised/50 sm:px-6"
        >
          <DeckCover
            :seed="track.id"
            :src="getTrackImage(provider, track.id)"
            class="w-12 shrink-0 rounded-lg border-2 border-ink"
          />
          <div class="min-w-0 flex-1">
            <p class="line-clamp-2 leading-snug font-bold sm:line-clamp-1">{{ track.name }}</p>
            <p class="truncate text-sm text-muted">
              {{ track.artists.join(", ") }}
            </p>
          </div>
          <span
            v-if="confidence !== undefined"
            class="shrink-0 text-sm text-muted tabular-nums max-sm:hidden"
            title="Certitude de l’IA"
          >
            {{ confidence }}&nbsp;%
          </span>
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
          <button
            v-if="isChecking && hasDoubt"
            type="button"
            :aria-label="`Valider ${category} pour ${track.name}`"
            title="Valider"
            class="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-ink bg-raised hover:bg-pile-lime hover:text-ink"
            @click="setManualCategory(track.id, category)"
          >
            <UIcon name="i-lucide-check" class="size-5" />
          </button>
        </li>
      </ul>
    </section>

    <div class="flex flex-wrap gap-3">
      <BrandButton
        v-if="provider === 'youtube' && piles.some(({ name }) => name)"
        class="max-sm:w-full"
        @click="emit('create')"
      >
        Créer les playlists
      </BrandButton>
      <BrandButton tone="plain" @click="emit('edit')">
        Modifier les catégories
      </BrandButton>
      <BrandButton tone="clear" @click="emit('change')">
        Trier une autre playlist
      </BrandButton>
    </div>
  </div>
</template>
