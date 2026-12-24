<!--
  Page du tableau de bord utilisateur.
  
  Affiche les applications musicales disponibles avec leur état de connexion.
  Vérifie les connexions Spotify et YouTube Music avant l'affichage, pour ne pas
  montrer un court instant un compte relié comme s'il ne l'était pas.
  
  Middleware : auth (nécessite authentification)
  
  Fonctionnalités :
  - Applications utilisables mises en avant, les autres dans une liste courte
  - Vérification des connexions Spotify et YouTube Music
-->
<script setup lang="ts">
const { musicApps } = useMusicApps();
const authStore = useAuthStore();

const usableApps = computed(() =>
  musicApps.value.filter((app) => !app.isCommingSoon && !app.isUnavailable)
);
const otherApps = computed(() =>
  musicApps.value.filter((app) => app.isCommingSoon || app.isUnavailable)
);

await callOnce(
  "musicConnections",
  () =>
    Promise.all([
      authStore.checkSpotifyConnection(),
      authStore.checkYoutubeConnection(),
    ]),
  { mode: "navigation" }
);

definePageMeta({
  middleware: "auth",
});

useHead({ title: "Tableau de bord" });
</script>

<template>
  <div>
    <DashboardTitle />

    <div class="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6 sm:py-14">
      <div class="grid max-w-3xl gap-5">
        <DashboardMusicAppCard
          v-for="musicApp in usableApps"
          :key="musicApp.name"
          :music-app="musicApp"
        />
      </div>

      <section>
        <h2 class="mb-3 font-semibold text-muted">Pas encore disponibles</h2>
        <ul class="flex max-w-3xl flex-wrap gap-2">
          <li
            v-for="musicApp in otherApps"
            :key="musicApp.name"
            class="flex min-h-11 items-center gap-2 rounded-xl border-2 border-plum-300 px-3 text-muted dark:border-raised"
          >
            <UIcon :name="musicApp.icon" class="size-5 shrink-0" />
            {{ musicApp.name }}
            <button
              v-if="musicApp.isConnected"
              type="button"
              class="min-h-11 cursor-pointer font-semibold text-content underline underline-offset-4"
              @click="musicApp.onDisconnect?.()"
            >
              Déconnecter
            </button>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
