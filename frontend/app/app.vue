<!--
  Composant racine de l'application Nuxt.
  
  Point d'entrée principal qui intègre :
  - UApp : Wrapper Nuxt UI
  - NuxtLayout : Système de layouts (default)
  - NuxtPage : Rendu des pages basé sur le routing
-->
<script setup lang="ts">
import { fr } from "@nuxt/ui/locale";

const colorMode = useColorMode();

// Couleur de la barre du navigateur sur mobile
useHead({
  meta: [
    {
      name: "theme-color",
      content: () => (colorMode.value === "light" ? "#ffffff" : "#3a1228"),
    },
  ],
});
</script>

<template>
  <UApp :locale="fr">
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
