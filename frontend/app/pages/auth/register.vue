<!--
  Page d'enregistrement utilisateur.
  
  Formulaire d'inscription avec validation Zod.
  Redirige vers /dashboard en cas de succès.
  
  Middleware : guest (redirige vers /dashboard si déjà authentifié)
  
  Fonctionnalités :
  - Formulaire email/username/password
  - Validation côté client (Zod)
  - Notifications toast pour les erreurs
  - Lien vers la page de connexion
  
  Pas de validation à la perte du focus : un message qui disparaît au moment du
  clic déplacerait le bouton d'envoi, et le clic serait perdu.
-->
<script setup lang="ts">
const { registerDatas, onSubmit } = useRegister();

definePageMeta({
  middleware: "guest",
});

useHead({ title: "Inscription" });
</script>

<template>
  <BrandAuthPanel
    title="Entre dans la partie"
    description="Crée un compte pour trier ta première playlist."
  >
    <UForm
      v-slot="{ loading }"
      :schema="registerSchema"
      :validate-on="['input']"
      :state="registerDatas"
      class="space-y-5"
      @submit="onSubmit"
    >
      <UFormField label="E-mail" name="email">
        <UInput
          v-model="registerDatas.email"
          type="email"
          autocomplete="email"
          class="w-full"
        />
      </UFormField>

      <UFormField label="Nom d’utilisateur" name="username">
        <UInput
          v-model="registerDatas.username"
          autocomplete="username"
          class="w-full"
        />
      </UFormField>

      <UFormField label="Mot de passe" name="password">
        <UInput
          v-model="registerDatas.password"
          type="password"
          autocomplete="new-password"
          class="w-full"
        />
      </UFormField>

      <UFormField label="Confirme le mot de passe" name="confirmPassword">
        <UInput
          v-model="registerDatas.confirmPassword"
          type="password"
          autocomplete="new-password"
          class="w-full"
        />
      </UFormField>

      <BrandButton type="submit" size="lg" :loading="loading" class="w-full">
        Créer mon compte
      </BrandButton>
    </UForm>

    <template #footer>
      Déjà un compte ?
      <NuxtLink
        to="/auth/login"
        class="inline-block py-2 font-bold text-berry-700 dark:text-pile-pink underline underline-offset-4"
      >
        Se connecter
      </NuxtLink>
    </template>
  </BrandAuthPanel>
</template>
