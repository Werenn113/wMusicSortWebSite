<!--
  Composant d'affichage et de sélection des playlists d'un service musical.
  
  Récupère les playlists de l'utilisateur depuis l'API backend et permet
  de sélectionner une playlist pour afficher ses tracks.
  
  Props :
  - provider : Service musical dont on lit les playlists
  - loading (v-model) : Indique si les tracks de la playlist choisie se chargent
  
  Fonctionnalités :
  - Chargement des playlists au montage du composant
  - Sélection visuelle de la playlist active
  - Récupération des tracks au clic
  - Gestion d'erreurs avec notifications toast
  - Mise à jour de l'état global via useSelectedPlaylist
-->
<script setup lang="ts">
import type { FetchError } from "ofetch";

const props = defineProps<{
  provider: MusicProvider;
}>();

const isLoading = defineModel<boolean>("loading", { default: false });

const { setPlaylist, clearPlaylist } = useSelectedPlaylist();
const toast = useToast();

// La playlist gardée en mémoire peut venir d'un autre service
clearPlaylist();

const { data: playlists, error } = await useFetch<
  Playlist[],
  FetchError<{ code?: string }>
>(`/api/${props.provider}/playlists`, {
  key: `${props.provider}Playlists`,
  credentials: "include",
});

const selectedPlaylist = ref<Playlist | null>(null);

const selectPlaylist = async (playlist: Playlist) => {
  if (playlist.tracksCount === null) {
    toast.add({
      title: "Playlist indisponible",
      description: "Spotify ne donne accès qu'aux playlists que tu as créées.",
      color: "warning",
    });
    return;
  }

  selectedPlaylist.value = playlist;
  clearPlaylist();
  isLoading.value = true;

  try {
    const tracks = await $fetch<Track[]>(
      `/api/${props.provider}/tracks/${playlist.id}`,
      { credentials: "include" }
    );
    // Une autre playlist a été choisie pendant le chargement
    if (selectedPlaylist.value?.id !== playlist.id) return;
    setPlaylist(playlist.name, tracks);
  } catch {
    if (selectedPlaylist.value?.id !== playlist.id) return;
    toast.add({
      title: "Aucun titre trouvé",
      description: "Les titres de la playlist n'ont pas pu être chargés.",
      color: "error",
    });
  } finally {
    if (selectedPlaylist.value?.id === playlist.id) isLoading.value = false;
  }
};
</script>

<template>
  <section class="panel flex min-w-0 flex-col overflow-hidden">
    <h2 class="px-5 pt-4 pb-3 font-display text-2xl">Playlists</h2>

    <p v-if="error" class="px-5 pb-5" role="alert">
      <template v-if="error.data?.code === 'reconnect_required'">
        Ta connexion a expiré. Reconnecte ton compte depuis le
        <NuxtLink to="/dashboard" class="font-bold underline"
          >tableau de bord</NuxtLink
        >.
      </template>
      <template v-else>
        Impossible de charger tes playlists. Recharge la page.
      </template>
    </p>
    <p v-else-if="!playlists?.length" class="px-5 pb-5 text-muted">
      Aucune playlist
    </p>

    <!-- Rangée à faire défiler sur mobile, liste verticale sur grand écran -->
    <ul
      v-else
      class="flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pt-1 pb-5 lg:max-h-[calc(100dvh-12rem)] lg:flex-col lg:gap-1 lg:overflow-y-auto lg:px-2 lg:pb-2"
    >
      <li
        v-for="playlist in playlists"
        :key="playlist.id"
        class="w-32 shrink-0 snap-start lg:w-full"
      >
        <button
          type="button"
          :aria-pressed="selectedPlaylist?.id === playlist.id"
          :class="[
            'flex w-full cursor-pointer flex-col gap-2 rounded-2xl border-2 p-2 text-left transition-colors focus-visible:-outline-offset-3 lg:flex-row lg:items-center lg:gap-3',
            selectedPlaylist?.id === playlist.id
              ? 'border-ink bg-pile-yellow text-ink focus-visible:outline-ink'
              : 'border-transparent hover:bg-raised',
            playlist.tracksCount === null ? 'opacity-60' : '',
          ]"
          @click="selectPlaylist(playlist)"
        >
          <DeckCover
            :seed="playlist.id"
            :src="playlist.image[0]"
            class="w-full shrink-0 rounded-xl border-2 border-ink lg:w-14"
          />
          <span class="block w-full min-w-0">
            <span class="block truncate font-bold">{{ playlist.name }}</span>
            <span class="block text-sm opacity-80">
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
  </section>
</template>
