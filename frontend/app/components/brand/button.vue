<!--
  Bouton de la charte graphique.
  
  Affiche un lien si "to" est fourni, sinon un bouton.
  
  Props :
  - to : Page vers laquelle naviguer
  - external : Recharge entièrement la page en naviguant
  - target : Onglet dans lequel ouvrir le lien
  - tone : Couleur du bouton
  - size : Taille du bouton
  - icon : Icône affichée avant le texte
  - type : Type du bouton HTML
  - loading : Affiche un indicateur de chargement et bloque le clic
  - disabled : Bloque le clic
-->
<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    to?: string;
    external?: boolean;
    target?: "_blank";
    tone?: "berry" | "yellow" | "plain" | "clear" | "danger";
    size?: "md" | "lg";
    icon?: string;
    type?: "button" | "submit";
    loading?: boolean;
    disabled?: boolean;
  }>(),
  { tone: "berry", size: "md", type: "button" }
);

const tones = {
  berry: "border-ink bg-berry-600 text-white hover:bg-berry-500",
  yellow: "border-ink bg-pile-yellow text-ink hover:bg-white",
  plain: "border-ink bg-raised text-content hover:bg-pile-yellow hover:text-ink",
  danger: "border-ink bg-pile-red text-ink hover:bg-white",
  clear: "border-transparent text-content hover:bg-raised",
};

const classes = computed(() => [
  "inline-flex items-center justify-center gap-2 rounded-full border-2 font-bold whitespace-nowrap transition active:scale-96",
  props.size === "lg" ? "min-h-14 px-7 text-lg" : "min-h-11 px-5",
  tones[props.tone],
]);
</script>

<template>
  <NuxtLink v-if="to" :to="to" :external="external" :target="target" :class="classes">
    <UIcon v-if="icon" :name="icon" class="size-5 shrink-0" />
    <slot />
  </NuxtLink>
  <button
    v-else
    :type="type"
    :disabled="disabled || loading"
    :aria-busy="loading"
    :class="[
      classes,
      'cursor-pointer disabled:cursor-not-allowed disabled:active:scale-100',
      loading
        ? ''
        : 'disabled:border-plum-300 dark:disabled:border-raised disabled:bg-transparent disabled:text-muted',
    ]"
  >
    <UIcon
      v-if="loading || icon"
      :name="loading ? 'i-lucide-loader-circle' : icon!"
      :class="['size-5 shrink-0', loading ? 'animate-spin' : '']"
    />
    <slot />
  </button>
</template>
