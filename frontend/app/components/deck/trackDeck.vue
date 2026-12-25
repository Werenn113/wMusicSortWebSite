<!--
  Paquet de cartes : affiche les morceaux un par un.
  
  Props :
  - tracks : Morceaux à afficher, avec leur catégorie actuelle
  - provider : Service musical des morceaux
  
  Fonctionnalités :
  - Navigation avec les boutons, les flèches du clavier ou en glissant la carte
  - Changement de catégorie en touchant une étiquette (gardé jusqu'au rechargement)
-->
<script setup lang="ts">
type SelectedTrack = ReturnType<
  typeof useSelectedPlaylist
>["selectedTracks"]["value"][number];

const props = defineProps<{
  tracks: { track: SelectedTrack; category: string }[];
  provider: MusicProvider;
}>();

const SWIPE_DISTANCE = 50;

const { getCategoryColor, setManualCategory } = useCategoryManager();

const index = ref(0);
const direction = ref(1);

// Déplacer un morceau peut le retirer du paquet affiché
watch(
  () => props.tracks.length,
  (length) => {
    index.value = Math.max(0, Math.min(index.value, length - 1));
  }
);

const current = computed(() => props.tracks[index.value]);

const options = computed(() =>
  [...(current.value?.track.categories ?? [])].sort(
    (a, b) => (b.confidence ?? 0) - (a.confidence ?? 0)
  )
);

const move = (step: 1 | -1) => {
  const target = index.value + step;
  if (target < 0 || target >= props.tracks.length) return;
  direction.value = step;
  index.value = target;
};

const chooseCategory = (name: string) => {
  if (current.value) setManualCategory(current.value.track.id, name);
};

let touchStart: { x: number; y: number } | null = null;

const onTouchStart = (event: TouchEvent) => {
  const touch = event.touches[0]!;
  touchStart = { x: touch.clientX, y: touch.clientY };
};

const onTouchEnd = (event: TouchEvent) => {
  if (!touchStart) return;
  const touch = event.changedTouches[0]!;
  const deltaX = touch.clientX - touchStart.x;
  const deltaY = touch.clientY - touchStart.y;
  touchStart = null;
  // Un geste surtout vertical fait défiler la page
  if (Math.abs(deltaX) < SWIPE_DISTANCE || Math.abs(deltaX) < Math.abs(deltaY)) {
    return;
  }
  move(deltaX < 0 ? 1 : -1);
};
</script>

<template>
  <div
    v-if="current"
    class="overflow-hidden bg-page px-4 pt-8 pb-6"
    @keydown.left="move(-1)"
    @keydown.right="move(1)"
  >
    <div
      class="relative mx-auto max-w-72 touch-pan-y sm:max-w-80"
      :style="{
        '--deal-to': `${direction * -60}%`,
        '--deal-turn': `${direction * -12}deg`,
      }"
      @touchstart.passive="onTouchStart"
      @touchend.passive="onTouchEnd"
    >
      <div
        v-if="tracks.length > 1"
        class="absolute inset-0 rotate-4 rounded-3xl border-3 border-ink bg-pile-yellow"
      ></div>
      <Transition name="deal" mode="out-in">
        <DeckMusicCard
          :key="current.track.id"
          :title="current.track.name"
          :artist="current.track.artists.join(', ')"
          :seed="current.track.id"
          :src="getTrackImage(provider, current.track.id)"
          class="relative"
        >
          <p
            :class="[
              'mx-auto mt-4 w-fit max-w-full truncate rounded-xl border-3 border-ink px-5 py-1.5 font-display text-xl text-ink',
              current.category ? getCategoryColor(current.category) : 'bg-white',
            ]"
          >
            {{ current.category || "Non trié" }}
          </p>
        </DeckMusicCard>
      </Transition>
    </div>

    <div class="mx-auto mt-8 flex max-w-80 items-center justify-between">
      <button
        type="button"
        aria-label="Titre précédent"
        :disabled="index === 0"
        class="flex size-14 cursor-pointer items-center justify-center rounded-full border-2 border-ink bg-raised hover:bg-pile-yellow hover:text-ink disabled:cursor-not-allowed disabled:border-plum-300 dark:disabled:border-raised disabled:bg-transparent disabled:text-plum-500"
        @click="move(-1)"
      >
        <UIcon name="i-lucide-arrow-left" class="size-6" />
      </button>
      <p class="font-bold tabular-nums" aria-live="polite">
        {{ index + 1 }} sur {{ tracks.length }}
      </p>
      <button
        type="button"
        aria-label="Titre suivant"
        :disabled="index === tracks.length - 1"
        class="flex size-14 cursor-pointer items-center justify-center rounded-full border-2 border-ink bg-raised hover:bg-pile-yellow hover:text-ink disabled:cursor-not-allowed disabled:border-plum-300 dark:disabled:border-raised disabled:bg-transparent disabled:text-plum-500"
        @click="move(1)"
      >
        <UIcon name="i-lucide-arrow-right" class="size-6" />
      </button>
    </div>

    <div
      v-if="options.length > 0"
      class="mx-auto mt-6 flex max-w-xl flex-wrap justify-center gap-2"
    >
      <button
        v-for="option in options"
        :key="option.name"
        type="button"
        :aria-pressed="current.category === option.name"
        :class="[
          'flex min-h-11 max-w-full cursor-pointer items-center gap-2 rounded-xl border-2 border-ink px-4 font-bold text-ink transition active:scale-96',
          getCategoryColor(option.name),
          current.category === option.name ? 'ring-3 ring-content' : '',
        ]"
        @click="chooseCategory(option.name)"
      >
        <span class="truncate">{{ option.name }}</span>
        <span v-if="option.confidence" class="font-medium tabular-nums">
          {{ option.confidence }}%
        </span>
      </button>
      <button
        type="button"
        :aria-pressed="current.category === ''"
        :class="[
          'min-h-11 cursor-pointer rounded-xl border-2 border-ink bg-raised px-4 font-bold transition active:scale-96',
          current.category === '' ? 'ring-3 ring-content' : '',
        ]"
        @click="chooseCategory('')"
      >
        Aucune
      </button>
    </div>
    <p v-else class="mt-6 text-center text-muted">
      L’IA n’a pas encore trié ce titre.
    </p>
  </div>
</template>
