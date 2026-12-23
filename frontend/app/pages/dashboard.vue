<!--
  Page du tableau de bord utilisateur.
  
  Affiche les applications musicales disponibles avec leur état de connexion.
  Vérifie automatiquement les connexions Spotify et YouTube Music au montage.
  
  Middleware : auth (nécessite authentification)
  
  Fonctionnalités :
  - Applications utilisables mises en avant, les autres dans une grille compacte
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

onMounted(() => {
  authStore.checkSpotifyConnection();
  authStore.checkYoutubeConnection();
});

definePageMeta({
  middleware: "auth",
});

useHead({ title: "Tableau de bord" });
</script>

<template>
  <div>
    <DashboardTitle />

    <div class="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 sm:py-14">
      <section>
        <h2 class="mb-4 font-display text-2xl">Ton appli de musique</h2>
        <div class="grid max-w-3xl gap-5">
          <DashboardMusicAppCard
            v-for="musicApp in usableApps"
            :key="musicApp.name"
            :music-app="musicApp"
          />
        </div>
      </section>

      <section>
        <h2 class="mb-4 font-display text-2xl">Pas encore jouables</h2>
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <DashboardMusicAppCard
            v-for="musicApp in otherApps"
            :key="musicApp.name"
            :music-app="musicApp"
          />
        </div>
      </section>
    </div>
  </div>
</template>
