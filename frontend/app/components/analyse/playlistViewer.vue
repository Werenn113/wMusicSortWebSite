<!--
  Première étape du tri : choix d'une playlist.
  
  Props :
  - playlists : Playlists du service musical
  - selectedId : Id de la playlist déjà choisie
  - isLoading : Indique si les playlists se chargent
  - error : Raison pour laquelle elles n'ont pas pu être chargées
  
  Events :
  - select : Émis avec la playlist choisie
  - retry : Émis pour recharger les playlists
  - reconnect : Émis pour relier à nouveau le compte musical
  
  Fonctionnalités :
  - Recherche par nom, sans tenir compte des accents ni des majuscules
-->
<script setup lang="ts">
const props = defineProps<{
  playlists: Playlist[];
  selectedId?: string;
  isLoading: boolean;
  error: "reconnect" | "quota" | "failed" | null;
}>();

const emit = defineEmits<{
  select: [playlist: Playlist];
  retry: [];
  reconnect: [];
}>();

/** En dessous, toutes les playlists se voient d'un coup d'œil */
const SEARCH_THRESHOLD = 8;

const search = ref("");

const visiblePlaylists = computed(() => {
  const query = stringNormalize(search.value.trim());
  return props.playlists.filter(({ name }) =>
    stringNormalize(name).includes(query)
  );
});
</script>

<template>
  <section aria-label="Playlists">
    <div v-if="error" class="panel p-6 text-center sm:p-10" role="alert">
      <p class="text-lg font-bold">
        {{
          error === "reconnect"
            ? "Ta connexion a expiré"
            : error === "quota"
            ? "YouTube ne répond plus pour aujourd’hui"
            : "Impossible de charger tes playlists"
        }}
      </p>
      <p class="mt-1 mb-5 text-muted">
        {{
          error === "reconnect"
            ? "Relie ton compte à nouveau, tu reviendras ici."
            : error === "quota"
            ? "La limite quotidienne est atteinte. Réessaie demain."
            : "Vérifie ta connexion internet, puis réessaie."
        }}
      </p>
      <BrandButton v-if="error === 'reconnect'" @click="emit('reconnect')">
        Reconnecter mon compte
      </BrandButton>
      <BrandButton v-else icon="i-lucide-rotate-cw" @click="emit('retry')">
        Réessayer
      </BrandButton>
    </div>

    <div
      v-else-if="isLoading"
      role="status"
      aria-label="Chargement des playlists"
      class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
    >
      <div
        v-for="placeholder in 10"
        :key="placeholder"
        class="aspect-4/5 animate-pulse rounded-2xl bg-panel"
      ></div>
    </div>

    <div v-else-if="playlists.length === 0" class="panel p-6 text-center sm:p-10">
      <p class="text-lg font-bold">Tu n’as pas encore de playlist</p>
      <p class="mt-1 mb-5 text-muted">
        Crée-en une dans ton appli de musique, puis reviens ici.
      </p>
      <BrandButton icon="i-lucide-rotate-cw" @click="emit('retry')">
        Actualiser
      </BrandButton>
    </div>

    <template v-else>
      <div v-if="playlists.length > SEARCH_THRESHOLD" class="relative mb-4 max-w-md">
        <UIcon
          name="i-lucide-search"
          class="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted"
        />
        <input
          v-model="search"
          type="search"
          aria-label="Chercher une playlist"
          placeholder="Chercher une playlist"
          class="min-h-12 w-full rounded-xl border-2 border-ink bg-panel pr-4 pl-12 text-base placeholder:text-muted"
        />
      </div>

      <p v-if="visiblePlaylists.length === 0" role="status" class="py-10 text-center">
        Aucune playlist ne correspond à « {{ search.trim() }} ».
      </p>

      <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <li v-for="playlist in visiblePlaylists" :key="playlist.id" class="min-w-0">
          <button
            type="button"
            :aria-pressed="selectedId === playlist.id"
            :class="[
              'flex h-full w-full cursor-pointer flex-col gap-2 rounded-2xl border-2 border-ink p-2.5 text-left transition',
              selectedId === playlist.id
                ? 'bg-pile-yellow text-ink'
                : 'bg-panel hover:-translate-y-0.5 hover:bg-raised',
              playlist.tracksCount === null ? 'opacity-60' : '',
            ]"
            @click="emit('select', playlist)"
          >
            <DeckCover
              :seed="playlist.id"
              :src="playlist.image[0]"
              class="w-full shrink-0 rounded-xl border-2 border-ink"
            />
            <span class="block w-full min-w-0 px-1 pb-1">
              <span class="line-clamp-2 leading-snug font-bold wrap-anywhere">{{
                playlist.name
              }}</span>
              <span class="mt-0.5 block text-sm opacity-80">
                {{
                  playlist.tracksCount === null
                    ? "Indisponible"
                    : formatTrackCount(playlist.tracksCount)
                }}
              </span>
            </span>
          </button>
        </li>
      </ul>
    </template>
  </section>
</template>
