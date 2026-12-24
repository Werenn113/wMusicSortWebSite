<!--
  Formulaire de changement de mot de passe.
  
  Le backend déconnecte les autres appareils une fois le mot de passe changé.
  
  Pas de validation à la perte du focus : un message qui disparaît au moment du
  clic déplacerait le bouton d'envoi, et le clic serait perdu.
-->
<script setup lang="ts">
import type { FormSubmitEvent } from "@nuxt/ui";

const authStore = useAuthStore();
const toast = useToast();
const { form, showError } = useFormErrors<PasswordSchema>();

const passwordDatas = reactive<Partial<PasswordSchema>>({
  currentPassword: undefined,
  newPassword: undefined,
  confirmPassword: undefined,
});

async function onSubmit(event: FormSubmitEvent<PasswordSchema>) {
  try {
    await authStore.updatePassword(event.data);
    passwordDatas.currentPassword = undefined;
    passwordDatas.newPassword = undefined;
    passwordDatas.confirmPassword = undefined;
    toast.add({
      title: "Mot de passe changé",
      description: "Tes autres appareils ont été déconnectés.",
      color: "success",
    });
  } catch (error) {
    showError(error);
  }
}
</script>

<template>
  <UForm
    ref="form"
    v-slot="{ loading }"
    :schema="passwordSchema"
    :validate-on="['input']"
    :state="passwordDatas"
    class="space-y-5"
    @submit="onSubmit"
  >
    <UFormField label="Mot de passe actuel" name="currentPassword">
      <UInput
        v-model="passwordDatas.currentPassword"
        type="password"
        autocomplete="current-password"
        class="w-full"
      />
    </UFormField>

    <UFormField
      label="Nouveau mot de passe"
      name="newPassword"
      help="6 caractères minimum."
    >
      <UInput
        v-model="passwordDatas.newPassword"
        type="password"
        autocomplete="new-password"
        class="w-full"
      />
    </UFormField>

    <UFormField label="Confirme le nouveau mot de passe" name="confirmPassword">
      <UInput
        v-model="passwordDatas.confirmPassword"
        type="password"
        autocomplete="new-password"
        class="w-full"
      />
    </UFormField>

    <BrandButton type="submit" :loading="loading">
      Changer le mot de passe
    </BrandButton>
  </UForm>
</template>
