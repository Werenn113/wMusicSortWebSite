<!--
  Composant de saisie pour créer de nouvelles catégories.
  
  Fournit un champ de texte avec validation en temps réel et bouton d'ajout.
  Gère les erreurs (doublons) avec feedback visuel.
  
  Props :
  - categories : Liste des catégories existantes (pour validation)
  
  Events :
  - add : Émis lors de l'ajout d'une catégorie valide
  
  Fonctionnalités :
  - Ajout via touche Entrée ou bouton
  - Animation de secousse en cas d'erreur
  - Bordure rouge si doublon détecté
-->
<script setup lang="ts">
const props = defineProps<{
  categories: Category[];
}>();

const emit = defineEmits<{
  add: [categoryName: string];
}>();

const categoriesRef = toRef(props, "categories");
const { newCategoryName, hasError, isShaking, validateAndGetName, resetInput } =
  useCategoryInput(categoriesRef);

const addCategory = () => {
  const validName = validateAndGetName();
  if (validName) {
    emit("add", validName);
    resetInput();
  }
};

/** Un nom est écrit mais pas encore ajouté */
const hasPendingName = computed(() => newCategoryName.value.trim() !== "");

// Permet au parent d'ajouter ce nom quand l'utilisateur lance le tri sans l'avoir validé
defineExpose({ hasPendingName, addCategory });
</script>

<template>
  <form @submit.prevent="addCategory">
    <div class="flex gap-2">
      <input
        id="new-category"
        v-model="newCategoryName"
        type="text"
        maxlength="255"
        aria-label="Nouvelle catégorie"
        placeholder="Nom de la catégorie"
        autocomplete="off"
        enterkeyhint="done"
        :aria-invalid="hasError"
        aria-describedby="new-category-error"
        :class="[
          'min-h-12 min-w-0 flex-1 rounded-xl border-2 px-4 text-base placeholder:text-muted',
          hasError ? 'border-berry-600 bg-raised dark:border-pile-red' : 'border-ink bg-page',
          isShaking ? 'animate-shake' : '',
        ]"
      />
      <BrandButton type="submit" tone="yellow" icon="i-lucide-plus">
        Ajouter
      </BrandButton>
    </div>
    <p
      id="new-category-error"
      role="status"
      class="text-sm font-semibold text-berry-700 dark:text-pile-red"
    >
      <span v-if="hasError" class="mt-1 block">
        Tu as déjà cette catégorie.
      </span>
    </p>
  </form>
</template>
