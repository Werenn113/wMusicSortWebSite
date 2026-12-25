<!--
  Page de connexion utilisateur.
  
  Formulaire de connexion avec validation Zod.
  Redirige vers la page demandée avant la connexion, ou vers les playlists.
  
  Middleware : guest (redirige vers /dashboard si déjà authentifié)
  
  Fonctionnalités :
  - Formulaire email/password
  - Validation côté client (Zod)
  - Message sous les champs si les identifiants sont faux
  - Lien vers la page d'enregistrement
-->
<script setup lang="ts">
const { loginDatas, hasWrongCredentials, onSubmit } = useLogin();

definePageMeta({
  middleware: "guest",
});

useHead({ title: "Connexion" });
</script>

<template>
  <BrandAuthPanel
    title="Re-bonjour !"
    description="Connecte-toi pour trier tes playlists."
  >
    <UForm
      v-slot="{ loading }"
      :schema="loginSchema"
      :validate-on="['input']"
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
        <BrandPasswordInput
          v-model="loginDatas.password"
          autocomplete="current-password"
        />
      </UFormField>

      <p
        v-if="hasWrongCredentials"
        role="alert"
        class="font-semibold text-berry-700 dark:text-pile-red"
      >
        E-mail ou mot de passe incorrect.
      </p>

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
