<!--
  Champ de mot de passe, avec un bouton pour afficher ce qui est écrit.
  
  Props :
  - modelValue (v-model) : Mot de passe
  - autocomplete : Indique au navigateur s'il doit proposer un mot de passe connu
-->
<script setup lang="ts">
defineProps<{
  autocomplete: "current-password" | "new-password";
}>();

const password = defineModel<string>();
const isVisible = ref(false);
</script>

<template>
  <UInput
    v-model="password"
    :type="isVisible ? 'text' : 'password'"
    :autocomplete="autocomplete"
    autocapitalize="none"
    spellcheck="false"
    class="w-full"
    :ui="{ base: 'pe-14', trailing: 'pe-1' }"
  >
    <template #trailing>
      <button
        type="button"
        :aria-label="isVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
        class="flex size-10 cursor-pointer items-center justify-center rounded-lg hover:bg-raised"
        @click="isVisible = !isVisible"
      >
        <UIcon :name="isVisible ? 'i-lucide-eye-off' : 'i-lucide-eye'" class="size-5" />
      </button>
    </template>
  </UInput>
</template>
