<!--
  Page d'analyse des playlists Spotify.
  
  Permet de créer des catégories et de trier les playlists Spotify.
  
  Middleware : spotify (nécessite authentification + connexion Spotify)
-->
<script setup lang="ts">
definePageMeta({
  middleware: "spotify",
});

useHead({ title: "Trier Spotify" });
</script>

<template>
  <AnalyseWorkspace provider="spotify" title="Spotify" />
</template>
