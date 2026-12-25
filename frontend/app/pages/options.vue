<!--
  Page d'options du compte.
  
  Middleware : auth (nécessite authentification)
  
  Fonctionnalités :
  - Modification du nom d'utilisateur, de l'e-mail et du mot de passe
  - Déconnexion de tous les appareils
  - Suppression du compte
-->
<script setup lang="ts">
const { onClickLogoutAllButton } = useLogout();

definePageMeta({
  middleware: "auth",
});

useHead({ title: "Options" });
</script>

<template>
  <div class="mx-auto w-full max-w-2xl space-y-6 px-4 py-10 sm:px-6 sm:py-14">
    <h1 class="font-display text-4xl leading-none sm:text-5xl">Options</h1>

    <OptionsSection title="Ton profil">
      <OptionsProfileForm />
    </OptionsSection>

    <OptionsSection
      title="Ton mot de passe"
      description="Le changer déconnecte tes autres appareils."
    >
      <OptionsPasswordForm />
    </OptionsSection>

    <OptionsSection
      title="Tes appareils"
      description="Déconnecte ton compte partout où il est ouvert, y compris ici."
    >
      <BrandButton tone="plain" @click="onClickLogoutAllButton">
        Déconnecter tous mes appareils
      </BrandButton>
    </OptionsSection>

    <OptionsSection
      title="Supprimer ton compte"
      description="Ton profil et tes liaisons Spotify et YouTube Music sont effacés. C’est définitif."
    >
      <OptionsDeleteAccount />
    </OptionsSection>
  </div>
</template>
