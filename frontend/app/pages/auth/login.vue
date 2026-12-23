<!--
  Page de connexion utilisateur.
  
  Formulaire de connexion avec validation Zod.
  Redirige vers /dashboard en cas de succès.
  
  Middleware : guest (redirige vers /dashboard si déjà authentifié)
  
  Fonctionnalités :
  - Formulaire email/password
  - Validation côté client (Zod)
  - Notifications toast pour les erreurs
  - Lien vers la page d'enregistrement
-->
<script setup lang="ts">
const { loginDatas, onSubmit } = useLogin();

definePageMeta({
  middleware: "guest",
});

useHead({ title: "Connexion" });
</script>

<template>
  <BrandAuthPanel
    title="Re-bonjour !"
    description="Connecte-toi pour reprendre tes cartes."
  >
    <UForm
      v-slot="{ loading }"
      :schema="loginSchema"
      :state="loginDatas"
      class="space-y-5"
      @submit="onSubmit"
    >
      <UFormField label="E-mail" name="email">
        <UInput
          v-model="loginDatas.email"
          type="email"
          autocomplete="email"
          class="w-full"
        />
      </UFormField>

      <UFormField label="Mot de passe" name="password">
        <UInput
          v-model="loginDatas.password"
          type="password"
          autocomplete="current-password"
          class="w-full"
        />
      </UFormField>

      <BrandButton type="submit" size="lg" :loading="loading" class="w-full">
        Se connecter
      </BrandButton>
    </UForm>

    <template #footer>
      Pas encore de compte ?
      <NuxtLink
        to="/auth/register"
        class="inline-block py-2 font-bold text-berry-700 dark:text-pile-pink underline underline-offset-4"
      >
        En créer un
      </NuxtLink>
    </template>
  </BrandAuthPanel>
</template>
