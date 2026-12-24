<!--
  Carte d'une application musicale utilisable, dans le tableau de bord.
  
  Props :
  - musicApp : Données de l'application musicale
  
  Fonctionnalités :
  - Non reliée : explique ce qui va se passer et ouvre la connexion
  - Reliée : mène au tri, avec une déconnexion à confirmer
-->
<script setup lang="ts">
const props = defineProps<{
  musicApp: MusicApp;
}>();

const isConfirming = ref(false);

const disconnect = () => {
  isConfirming.value = false;
  props.musicApp.onDisconnect?.();
};
</script>

<template>
  <div class="panel flex flex-col overflow-hidden sm:flex-row sm:items-stretch">
    <div
      class="flex items-center justify-center border-ink bg-pile-red py-6 text-ink max-sm:border-b-2 sm:w-52 sm:border-r-2"
    >
      <UIcon :name="musicApp.icon" class="size-20" />
    </div>
    <div class="flex min-w-0 flex-1 flex-col gap-5 p-5 sm:justify-center sm:p-7">
      <div>
        <h2 class="font-display text-3xl leading-tight">
          {{
            musicApp.isConnected
              ? `${musicApp.name} est relié`
              : `Relie ${musicApp.name}`
          }}
        </h2>
        <p class="mt-2 text-muted">
          {{
            musicApp.isConnected
              ? "Tes playlists sont prêtes à être triées."
              : "Une fenêtre s’ouvre pour te connecter à ton compte. wMusicSort lit tes playlists et ne les modifie jamais."
          }}
        </p>
      </div>

      <div v-if="!musicApp.isConnected">
        <BrandButton
          size="lg"
          :loading="musicApp.isConnecting"
          class="max-sm:w-full"
          @click="musicApp.onConnect?.()"
        >
          {{ musicApp.isConnecting ? "Termine dans la fenêtre…" : "Relier mon compte" }}
        </BrandButton>
      </div>

      <div v-else-if="isConfirming" role="group" aria-label="Déconnexion">
        <p class="mb-3 font-semibold">
          Déconnecter {{ musicApp.name }} ? Tu pourras le relier à nouveau.
        </p>
        <div class="flex flex-wrap gap-3">
          <BrandButton tone="danger" @click="disconnect">Déconnecter</BrandButton>
          <BrandButton tone="plain" @click="isConfirming = false">Annuler</BrandButton>
        </div>
      </div>

      <div v-else class="flex flex-wrap items-center gap-3">
        <BrandButton
          v-if="musicApp.analysePath"
          :to="musicApp.analysePath"
          size="lg"
          class="max-sm:w-full"
        >
          Trier mes playlists
        </BrandButton>
        <BrandButton tone="clear" class="max-sm:w-full" @click="isConfirming = true">
          Déconnecter
        </BrandButton>
      </div>
    </div>
  </div>
</template>
