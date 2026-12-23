<!--
  Composant d'affichage des catégories sous forme de étiquettes.
  
  Affiche la liste des catégories créées avec un bouton de suppression.
  Chaque catégorie a une couleur unique.
  
  Props :
  - categories : Liste des catégories à afficher
  
  Events :
  - remove : Émis lors du clic sur le bouton de suppression
-->
<script setup lang="ts">
defineProps<{
  categories: Category[];
}>();

const emit = defineEmits<{
  remove: [categoryName: string];
}>();

const removeCategory = (categoryName: string) => {
  emit("remove", categoryName);
};
</script>

<template>
  <ul v-if="categories.length > 0" class="flex flex-wrap gap-2">
    <li
      v-for="category in categories"
      :key="category.name"
      :class="[
        'inline-flex max-w-full items-center rounded-xl border-2 border-ink pl-4 font-bold text-ink',
        category.color,
      ]"
    >
      <span class="truncate">{{ category.name }}</span>
      <button
        type="button"
        :aria-label="`Supprimer ${category.name}`"
        class="flex size-10 focus-visible:outline-ink focus-visible:-outline-offset-4 shrink-0 cursor-pointer items-center justify-center rounded-lg hover:bg-ink/15"
        @click="removeCategory(category.name)"
      >
        <UIcon name="i-lucide-x" class="size-4" />
      </button>
    </li>
  </ul>
</template>
