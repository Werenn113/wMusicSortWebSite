<!--
  Layout par défaut de l'application.
  
  Fournit la structure commune à toutes les pages :
  - Header avec navigation et authentification
  - Contenu principal (slot)
  - Footer
-->
<template>
  <div class="flex min-h-dvh flex-col">
    <HeaderBar />

    <main class="flex flex-1 flex-col">
      <slot />
    </main>

    <FooterBar />
  </div>
</template>
