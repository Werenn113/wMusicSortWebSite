<!--
  Tri d'une playlist en trois étapes, commun à tous les services musicaux :
  choisir une playlist, créer des catégories, vérifier le résultat.
  
  La playlist et l'étape sont dans l'adresse : le bouton retour du navigateur
  revient à l'étape précédente, et recharger la page garde la playlist.
  
  Props :
  - provider : Service musical dont on lit les playlists
-->
<script setup lang="ts">
import type { FetchError } from "ofetch";

const props = defineProps<{
  provider: MusicProvider;
}>();

const HEADINGS = [
  { title: "Choisis une playlist", description: "Celle que tu veux ranger." },
  {
    title: "Crée tes catégories",
    description:
      "L’IA range chaque titre dans celle qui lui va le mieux. Elle peut se tromper, tu pourras corriger.",
  },
  {
    title: "Vérifie le résultat",
    description: "L’IA peut se tromper : change la catégorie des titres mal rangés.",
  },
];

const route = useRoute();
const router = useRouter();
const toast = useToast();
const { selectedTracks, setPlaylist, clearPlaylist } = useSelectedPlaylist();
const { restoreCategories } = useCategoryManager();
const { spotifyConnection } = useSpotifyLogin();
const { youtubeConnection } = useYoutubeConnection();
const analysis = useStartAnalysis();

// La playlist gardée en mémoire peut venir d'un autre service
clearPlaylist();

const {
  data: playlists,
  error,
  status,
  refresh,
} = useFetch<Playlist[], FetchError<{ code?: string }>>(
  `/api/${props.provider}/playlists`,
  {
    key: `${props.provider}Playlists`,
    credentials: "include",
    lazy: true,
  }
);

const playlistsError = computed(() => {
  if (!error.value) return null;
  return error.value.data?.code === "reconnect_required" ? "reconnect" : "failed";
});

/** Playlist de l'adresse, ou la dernière choisie quand on revient à la première étape */
const lastPlaylistId = ref<string>();
const playlistId = computed(() => route.query.playlist?.toString());
const playlist = computed(() =>
  playlists.value?.find(({ id }) => id === playlistId.value)
);

const headingText = computed(() => {
  if (step.value === 3 && analysis.isLoading.value) {
    return { title: "Tri en cours", description: "Ça peut prendre une minute ou deux." };
  }
  if (step.value === 3 && selectedTracks.value.every((track) => !track.categories?.length)) {
    return { title: "Rien n’est encore trié", description: "Tes catégories sont gardées." };
  }
  return HEADINGS[step.value - 1]!;
});

const hasResult = computed(() => analysis.analysedCategories.value.length > 0);
const step = computed(() => {
  if (!playlist.value) return 1;
  return route.query.etape === "resultat" && hasResult.value ? 3 : 2;
});
const reachableStep = computed(() => {
  if (hasResult.value) return 3;
  return playlist.value || lastPlaylistId.value ? 2 : 1;
});

const goToStep = (target: number) => {
  if (target === step.value) return;
  router.push({
    query:
      target === 1
        ? {}
        : {
            playlist: playlistId.value ?? lastPlaylistId.value,
            ...(target === 3 && { etape: "resultat" }),
          },
  });
};

const selectPlaylist = ({ id, tracksCount }: Playlist) => {
  if (tracksCount === null) {
    toast.add({
      title: "Playlist indisponible",
      description: "Spotify ne donne accès qu'aux playlists que tu as créées.",
      color: "warning",
    });
    return;
  }
  router.push({ query: { playlist: id } });
};

const isLoadingTracks = ref(false);
const hasTracksFailed = ref(false);

const loadTracks = async () => {
  const target = playlist.value;
  if (!target) return;

  lastPlaylistId.value = target.id;
  analysis.resetAnalysis();
  clearPlaylist();
  hasTracksFailed.value = false;
  isLoadingTracks.value = true;

  try {
    const tracks = await $fetch<Track[]>(
      `/api/${props.provider}/tracks/${encodeURIComponent(target.id)}`,
      { credentials: "include" }
    );
    // Une autre playlist a été choisie pendant le chargement
    if (lastPlaylistId.value !== target.id) return;
    setPlaylist(target.name, tracks);
  } catch {
    if (lastPlaylistId.value === target.id) hasTracksFailed.value = true;
  } finally {
    if (lastPlaylistId.value === target.id) isLoadingTracks.value = false;
  }
};

const startAnalysis = () => {
  analysis.startAnalysis();
  goToStep(3);
};

const reconnect = () => {
  const connect = props.provider === "youtube" ? youtubeConnection : spotifyConnection;
  connect(() => refresh());
};

const heading = useTemplateRef("heading");

onMounted(() => {
  restoreCategories();
  watch(
    () => playlist.value?.id,
    (id) => {
      if (id && id !== lastPlaylistId.value) loadTracks();
    },
    { immediate: true }
  );
  // Chaque étape s'affiche depuis le haut, et son titre est lu par les lecteurs d'écran
  watch(
    step,
    () => {
      window.scrollTo({ top: 0, behavior: "instant" });
      heading.value?.focus({ preventScroll: true });
    },
    { flush: "post" }
  );
});
</script>

<template>
  <div class="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
    <AnalyseStepper :current="step" :reachable="reachableStep" @go="goToStep" />

    <div class="mt-7 mb-6">
      <h1
        ref="heading"
        tabindex="-1"
        class="font-display text-4xl leading-none outline-none sm:text-5xl"
      >
        {{ headingText.title }}
      </h1>
      <p class="mt-2 text-lg text-muted">
        {{ headingText.description }}
      </p>
    </div>

    <AnalysePlaylistViewer
      v-if="step === 1"
      :playlists="playlists ?? []"
      :selected-id="lastPlaylistId"
      :is-loading="status === 'pending' || status === 'idle'"
      :error="playlistsError"
      @select="selectPlaylist"
      @retry="refresh()"
      @reconnect="reconnect"
    />

    <AnalyseCategoryManager
      v-else-if="step === 2 && playlist"
      :playlist="playlist"
      :is-loading="isLoadingTracks || playlist.id !== lastPlaylistId"
      :has-failed="hasTracksFailed"
      :is-sorting="analysis.isLoading.value"
      :is-up-to-date="analysis.isUpToDate.value"
      @start="startAnalysis"
      @result="goToStep(3)"
      @change="goToStep(1)"
      @retry="loadTracks"
    />

    <AnalyseProgress
      v-else-if="analysis.isLoading.value"
      :done="analysis.processedCount.value"
      :total="selectedTracks.length"
      @stop="analysis.stopAnalysis"
    />

    <AnalyseTracksViewer
      v-else
      :provider="provider"
      :error="analysis.error.value"
      @retry="analysis.startAnalysis"
      @edit="goToStep(2)"
      @change="goToStep(1)"
    />
  </div>
</template>
