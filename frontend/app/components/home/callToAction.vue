<!--
  Bouton principal de la page d'accueil.
  
  Mène à l'inscription, ou au tri si l'utilisateur est connecté.
  La page est pré-rendue sans utilisateur, d'où le ClientOnly.
-->
<script setup lang="ts">
const authStore = useAuthStore();
</script>

<template>
  <ClientOnly>
    <BrandButton
      :to="authStore.isAuthenticated ? '/youtube/analyse' : '/auth/register'"
      tone="yellow"
      size="lg"
    >
      {{ authStore.isAuthenticated ? "Trier mes playlists" : "Créer un compte" }}
    </BrandButton>
    <template #fallback>
      <BrandButton to="/auth/register" tone="yellow" size="lg">
        Créer un compte
      </BrandButton>
    </template>
  </ClientOnly>
</template>
