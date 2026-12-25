<!--
  Composant du pied de page principal.
  
  Affiche le nom de l'application, sa description, les liens de navigation
  et les auteurs du site.
-->
<script setup lang="ts">
const authors = [
  { role: "Créé par", name: "Werenn (Baptiste Marchand)" },
  { role: "Idée des cartes :", name: "Katell Leroux" },
];
</script>

<template>
  <footer class="on-dark bg-ink text-white">
    <div
      class="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-end md:justify-between"
    >
      <div>
        <p class="font-display text-4xl text-pile-pink sm:text-5xl">
          wMusicSort
        </p>
        <p class="mt-2 text-plum-300">Tes playlists, rangées par catégorie.</p>
      </div>

      <nav aria-label="Pied de page" class="flex flex-wrap gap-x-6 font-semibold">
        <NuxtLink to="/" class="py-3 hover:text-pile-yellow">Accueil</NuxtLink>
        <NuxtLink to="/#how" class="py-3 hover:text-pile-yellow">
          Comment ça marche
        </NuxtLink>
        <NuxtLink to="/dashboard" class="py-3 hover:text-pile-yellow">
          Tableau de bord
        </NuxtLink>
        <NuxtLink to="/confidentialite" class="py-3 hover:text-pile-yellow">
          Confidentialité
        </NuxtLink>
      </nav>
    </div>

    <div class="mx-auto max-w-7xl px-4 pb-10 sm:px-6">
      <dl
        class="flex flex-col gap-x-10 gap-y-2 border-t-2 border-plum-700 pt-6 sm:flex-row sm:flex-wrap"
      >
        <div v-for="author in authors" :key="author.name" class="flex flex-wrap gap-x-2">
          <dt class="text-plum-300">{{ author.role }}</dt>
          <dd class="font-semibold">{{ author.name }}</dd>
        </div>
      </dl>
    </div>
  </footer>
</template>
