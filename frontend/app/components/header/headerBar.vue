<!--
  Barre de navigation fixée en haut de toutes les pages.
-->
<script setup lang="ts">
const authStore = useAuthStore();
</script>

<template>
  <header class="sticky top-0 z-40 border-b-2 border-ink bg-panel">
    <nav
      aria-label="Navigation principale"
      class="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6"
    >
      <HeaderPageTitle title="wMusicSort" />

      <div class="ml-auto flex items-center gap-1 sm:gap-2">
        <!-- La page d'accueil est pré-rendue sans utilisateur : l'état connecté et le thème ne sont connus que du navigateur -->
        <ClientOnly>
          <BrandButton
            :to="authStore.isAuthenticated ? '/youtube/analyse' : '/#how'"
            tone="clear"
            class="max-md:hidden"
          >
            {{ authStore.isAuthenticated ? "Trier mes playlists" : "Comment ça marche" }}
          </BrandButton>
          <HeaderThemeMenu />
          <HeaderAuthButtons />
        </ClientOnly>
      </div>
    </nav>
  </header>
</template>
