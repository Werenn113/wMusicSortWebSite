<!--
  Page d'analyse des playlists YouTube Music.
  
  Permet de créer des catégories et de trier les playlists YouTube Music.
  
  Middleware : youtube (nécessite authentification + connexion YouTube Music)
-->
<script setup lang="ts">
definePageMeta({
  middleware: "youtube",
});

useHead({ title: "Trier YouTube Music" });
</script>

<template>
  <AnalyseWorkspace provider="youtube" title="YouTube Music" />
</template>
