<!--
  Composant du pied de page principal.
  
  Affiche le nom de l'application, sa description et les liens de navigation.
-->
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
  </footer>
</template>
