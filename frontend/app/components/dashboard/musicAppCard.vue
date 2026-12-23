<!--
  Carte représentant une application musicale dans le dashboard.
  
  Affiche les informations d'une app musicale avec ses boutons d'action.
  
  Props :
  - musicApp : Données de l'application musicale
  
  Fonctionnalités :
  - État de connexion (Connecté, Non connecté, Bientôt, indisponible)
  - Boutons Connect/Déconnecter
  - Lien vers la page d'analyse (si connecté)
  - Version réduite pour les apps à venir et indisponibles
-->
<script setup lang="ts">
const props = defineProps<{
  musicApp: MusicApp;
}>();

const isUsable = computed(
  () => !props.musicApp.isCommingSoon && !props.musicApp.isUnavailable
);

const status = computed(() => {
  if (props.musicApp.isUnavailable) return "Temporairement indisponible";
  if (props.musicApp.isConnected) return "Connecté";
  if (props.musicApp.isCommingSoon) return "Bientôt";
  return "Non connecté";
});

const handleConnect = () => {
  props.musicApp.onConnect?.();
};

const handleDisconnect = () => {
  props.musicApp.onDisconnect?.();
};
</script>

<template>
  <!-- App utilisable -->
  <div
    v-if="isUsable"
    class="panel flex flex-col overflow-hidden sm:flex-row sm:items-stretch"
  >
    <div
      class="flex items-center justify-center border-ink bg-pile-red py-8 text-ink max-sm:border-b-2 sm:w-52 sm:border-r-2"
    >
      <UIcon :name="musicApp.icon" class="size-20" />
    </div>
    <div class="flex flex-1 flex-col gap-5 p-6 sm:justify-center">
      <div>
        <h3 class="font-display text-3xl leading-tight">{{ musicApp.name }}</h3>
        <p class="mt-1 flex items-center gap-2">
          <span
            :class="[
              'size-3 rounded-full border-2 border-ink',
              musicApp.isConnected ? 'bg-pile-lime' : 'bg-page',
            ]"
          ></span>
          {{ status }}
        </p>
      </div>
      <div class="flex flex-wrap gap-3">
        <template v-if="musicApp.isConnected">
          <BrandButton v-if="musicApp.analysePath" :to="musicApp.analysePath">
            Trier mes playlists
          </BrandButton>
          <BrandButton tone="plain" @click="handleDisconnect">
            Déconnecter
          </BrandButton>
        </template>
        <BrandButton v-else @click="handleConnect">Connecter</BrandButton>
      </div>
    </div>
  </div>

  <!-- App indisponible ou à venir -->
  <div
    v-else
    class="flex min-h-18 flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border-2 border-plum-300 dark:border-raised px-4 py-3"
  >
    <UIcon :name="musicApp.icon" class="size-7 shrink-0 text-muted" />
    <div class="min-w-0 flex-1">
      <h3 class="font-bold">{{ musicApp.name }}</h3>
      <p class="text-sm text-muted">{{ status }}</p>
    </div>
    <BrandButton
      v-if="musicApp.isConnected"
      tone="plain"
      @click="handleDisconnect"
    >
      Déconnecter
    </BrandButton>
  </div>
</template>
