<!--
  Formulaire de modification du nom d'utilisateur et de l'e-mail.
  
  Le mot de passe actuel n'est demandé que si l'e-mail change.
  
  Pas de validation à la perte du focus : un message qui disparaît au moment du
  clic déplacerait le bouton d'envoi, et le clic serait perdu.
-->
<script setup lang="ts">
import type { FormSubmitEvent } from "@nuxt/ui";

const authStore = useAuthStore();
const toast = useToast();
const { form, showError } = useFormErrors<ProfileSchema>();

const profileDatas = reactive<ProfileSchema>({
  username: authStore.user?.username ?? "",
  email: authStore.user?.email ?? "",
  currentPassword: undefined,
});

const isEmailChanged = computed(
  () => profileDatas.email !== authStore.user?.email
);
const isChanged = computed(
  () =>
    isEmailChanged.value || profileDatas.username !== authStore.user?.username
);

async function onSubmit(event: FormSubmitEvent<ProfileSchema>) {
  try {
    await authStore.updateProfile(event.data);
    profileDatas.username = authStore.user?.username ?? "";
    profileDatas.currentPassword = undefined;
    toast.add({ title: "Profil enregistré", color: "success" });
  } catch (error) {
    showError(error);
  }
}
</script>

<template>
  <UForm
    ref="form"
    v-slot="{ loading }"
    :schema="profileSchema"
    :validate-on="['input']"
    :state="profileDatas"
    class="space-y-5"
    @submit="onSubmit"
  >
    <UFormField label="Nom d’utilisateur" name="username">
      <UInput
        v-model="profileDatas.username"
        autocomplete="username"
        class="w-full"
      />
    </UFormField>

    <UFormField label="E-mail" name="email">
      <UInput
        v-model="profileDatas.email"
        type="email"
        autocomplete="email"
        class="w-full"
      />
    </UFormField>

    <UFormField
      v-if="isEmailChanged"
      label="Mot de passe actuel"
      name="currentPassword"
      help="Demandé pour changer d’e-mail, car il sert à te connecter."
    >
      <UInput
        v-model="profileDatas.currentPassword"
        type="password"
        autocomplete="current-password"
        class="w-full"
      />
    </UFormField>

    <BrandButton type="submit" :loading="loading" :disabled="!isChanged">
      Enregistrer
    </BrandButton>
  </UForm>
</template>
