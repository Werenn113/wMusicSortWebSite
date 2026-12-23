<!--
  Barre de navigation fixée en haut de toutes les pages.
-->
<template>
  <header class="sticky top-0 z-40 border-b-2 border-ink bg-panel">
    <nav
      aria-label="Navigation principale"
      class="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6"
    >
      <HeaderPageTitle title="wMusicSort" />

      <div class="ml-auto flex items-center gap-1 sm:gap-2">
        <BrandButton to="/#how" tone="clear" class="max-md:hidden">
          Comment ça marche
        </BrandButton>
        <!-- La page d'accueil est pré-rendue sans utilisateur : l'état connecté et le thème ne sont connus que du navigateur -->
        <ClientOnly>
          <HeaderThemeMenu />
          <HeaderAuthButtons />
        </ClientOnly>
      </div>
    </nav>
  </header>
</template>
