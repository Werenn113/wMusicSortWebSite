<!--
  Suppression du compte, confirmée par le mot de passe.
  
  Pas de validation à la perte du focus : un message qui disparaît au moment du
  clic déplacerait le bouton d'envoi, et le clic serait perdu.
-->
<script setup lang="ts">
import type { FormSubmitEvent } from "@nuxt/ui";

const authStore = useAuthStore();
const { leaveSession } = useLogout();
const { form, showError } = useFormErrors<DeleteAccountSchema>();

const isConfirming = ref(false);
const accountDatas = reactive<Partial<DeleteAccountSchema>>({
  currentPassword: undefined,
});

function cancel() {
  isConfirming.value = false;
  accountDatas.currentPassword = undefined;
}

async function onSubmit(event: FormSubmitEvent<DeleteAccountSchema>) {
  try {
    await authStore.deleteAccount(event.data);
    leaveSession("Compte supprimé", "Tes données ont été effacées.");
  } catch (error) {
    showError(error);
  }
}
</script>

<template>
  <BrandButton v-if="!isConfirming" tone="danger" @click="isConfirming = true">
    Supprimer mon compte
  </BrandButton>

  <UForm
    v-else
    ref="form"
    v-slot="{ loading }"
    :schema="deleteAccountSchema"
    :validate-on="['input']"
    :state="accountDatas"
    class="space-y-5"
    @submit="onSubmit"
  >
    <UFormField label="Confirme avec ton mot de passe" name="currentPassword">
      <UInput
        v-model="accountDatas.currentPassword"
        type="password"
        autocomplete="current-password"
        autofocus
        class="w-full"
      />
    </UFormField>

    <div class="flex flex-wrap gap-3">
      <BrandButton type="submit" tone="danger" :loading="loading">
        Supprimer définitivement
      </BrandButton>
      <BrandButton tone="plain" @click="cancel">Annuler</BrandButton>
    </div>
  </UForm>
</template>
