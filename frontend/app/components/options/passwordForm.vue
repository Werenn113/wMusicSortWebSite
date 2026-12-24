<!--
  Formulaire de changement de mot de passe.
  
  Les champs ne s'affichent qu'à la demande.
  Le backend déconnecte les autres appareils une fois le mot de passe changé.
  
  Pas de validation à la perte du focus : un message qui disparaît au moment du
  clic déplacerait le bouton d'envoi, et le clic serait perdu.
-->
<script setup lang="ts">
import type { FormSubmitEvent } from "@nuxt/ui";

const authStore = useAuthStore();
const toast = useToast();
const { form, showError } = useFormErrors<PasswordSchema>();

const isEditing = ref(false);
const passwordDatas = reactive<Partial<PasswordSchema>>({
  currentPassword: undefined,
  newPassword: undefined,
  confirmPassword: undefined,
});

function close() {
  isEditing.value = false;
  passwordDatas.currentPassword = undefined;
  passwordDatas.newPassword = undefined;
  passwordDatas.confirmPassword = undefined;
}

async function onSubmit(event: FormSubmitEvent<PasswordSchema>) {
  try {
    await authStore.updatePassword(event.data);
    close();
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
  <BrandButton v-if="!isEditing" tone="plain" @click="isEditing = true">
    Changer le mot de passe
  </BrandButton>

  <UForm
    v-else
    ref="form"
    v-slot="{ loading }"
    :schema="passwordSchema"
    :validate-on="['input']"
    :state="passwordDatas"
    class="space-y-5"
    @submit="onSubmit"
  >
    <UFormField label="Mot de passe actuel" name="currentPassword">
      <BrandPasswordInput
        v-model="passwordDatas.currentPassword"
        autocomplete="current-password"
      />
    </UFormField>

    <UFormField
      label="Nouveau mot de passe"
      name="newPassword"
      help="6 caractères minimum."
    >
      <BrandPasswordInput
        v-model="passwordDatas.newPassword"
        autocomplete="new-password"
      />
    </UFormField>

    <UFormField label="Confirme le nouveau mot de passe" name="confirmPassword">
      <BrandPasswordInput
        v-model="passwordDatas.confirmPassword"
        autocomplete="new-password"
      />
    </UFormField>

    <div class="flex flex-wrap gap-3">
      <BrandButton type="submit" :loading="loading">Enregistrer</BrandButton>
      <BrandButton tone="plain" @click="close">Annuler</BrandButton>
    </div>
  </UForm>
</template>
