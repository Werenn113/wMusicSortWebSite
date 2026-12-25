<!--
  Composant des boutons d'authentification dans le header.
  
  Affiche différents boutons selon l'état d'authentification :
  - Non authentifié : Boutons Connexion / Inscription
  - Authentifié : Dropdown menu avec username, tableau de bord, options et déconnexion
  
  Fonctionnalités :
  - Affichage conditionnel selon authStore
  - Menu déroulant pour utilisateur connecté
  - Actions de navigation et déconnexion
-->
<script setup lang="ts">
const authStore = useAuthStore();
const { onClickLogoutButton } = useLogout();

const dropdownItems = [
  [
    { label: "Trier mes playlists", icon: "i-lucide-list-music", to: "/youtube/analyse" },
    { label: "Tableau de bord", icon: "i-lucide-layers", to: "/dashboard" },
    { label: "Options", icon: "i-lucide-settings", to: "/options" },
  ],
  [
    {
      label: "Se déconnecter",
      icon: "i-lucide-log-out",
      onSelect: onClickLogoutButton,
    },
  ],
];
</script>

<template>
  <template v-if="!authStore.isAuthenticated">
    <BrandButton to="/auth/login" tone="clear" class="max-sm:px-2 max-[359px]:px-1 max-[359px]:text-sm">
      Connexion
    </BrandButton>
    <BrandButton to="/auth/register" class="max-sm:px-4 max-[359px]:px-3 max-[359px]:text-sm">Inscription</BrandButton>
  </template>

  <UDropdownMenu v-else :items="dropdownItems" :content="{ align: 'end' }">
    <button
      type="button"
      class="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 border-ink bg-raised py-1 pr-3 pl-1 font-bold hover:bg-pile-yellow hover:text-ink"
    >
      <BrandFace
        :seed="authStore.user?.username ?? ''"
        class="size-8 rounded-full border-2 border-ink"
      />
      <span class="max-w-28 truncate sm:max-w-48">{{
        authStore.user?.username
      }}</span>
      <UIcon name="i-lucide-chevron-down" class="size-4 shrink-0" />
    </button>
  </UDropdownMenu>
</template>
