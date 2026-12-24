<!--
  Page d'enregistrement utilisateur.
  
  Formulaire d'inscription avec validation Zod.
  Redirige vers /dashboard en cas de succès.
  
  Middleware : guest (redirige vers /dashboard si déjà authentifié)
  
  Fonctionnalités :
  - Formulaire email/username/password
  - Validation côté client (Zod)
  - Erreurs affichées sous le champ concerné
  - Code d'invitation, si le backend en demande un
  - Lien vers la page de connexion
  
  Pas de validation à la perte du focus : un message qui disparaît au moment du
  clic déplacerait le bouton d'envoi, et le clic serait perdu.
-->
<script setup lang="ts">
const { form, registerDatas, onSubmit } = useRegister();

definePageMeta({
  middleware: "guest",
});

useHead({ title: "Inscription" });

const { data: registration } = await useFetch<{ inviteRequired: boolean }>(
  "/api/auth/registration"
);
</script>

<template>
  <BrandAuthPanel
    title="Crée ton compte"
    description="Tu pourras ensuite trier ta première playlist."
  >
    <UForm
      ref="form"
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

      <UFormField label="Nom d’utilisateur" name="username" help="3 caractères minimum.">
        <UInput
          v-model="registerDatas.username"
          autocomplete="username"
          class="w-full"
        />
      </UFormField>

      <UFormField label="Mot de passe" name="password" help="8 caractères minimum.">
        <BrandPasswordInput
          v-model="registerDatas.password"
          autocomplete="new-password"
        />
      </UFormField>

      <UFormField label="Confirme le mot de passe" name="confirmPassword">
        <BrandPasswordInput
          v-model="registerDatas.confirmPassword"
          autocomplete="new-password"
        />
      </UFormField>

      <UFormField
        v-if="registration?.inviteRequired"
        label="Code d’invitation"
        name="inviteCode"
        help="Demande-le à la personne qui t’a parlé du site."
      >
        <UInput
          v-model="registerDatas.inviteCode"
          autocomplete="off"
          class="w-full"
        />
      </UFormField>

      <BrandButton type="submit" size="lg" :loading="loading" class="w-full">
        Créer mon compte
      </BrandButton>
    </UForm>

    <template #footer>
      <p>
        En créant un compte, tu acceptes la
        <NuxtLink to="/confidentialite" class="underline underline-offset-4">
          politique de confidentialité</NuxtLink>.
      </p>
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
