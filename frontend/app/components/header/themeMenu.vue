<!--
  Menu de choix du thème : clair, sombre, ou celui de l'appareil.
  
  Le choix est gardé dans le navigateur par le module color-mode.
-->
<script setup lang="ts">
const colorMode = useColorMode();

const themes = [
  { value: "light", label: "Clair", icon: "i-lucide-sun" },
  { value: "dark", label: "Sombre", icon: "i-lucide-moon" },
  { value: "system", label: "Automatique", icon: "i-lucide-monitor" },
];

const items = computed(() =>
  themes.map(({ value, label, icon }) => ({
    label,
    icon,
    type: "checkbox" as const,
    checked: colorMode.preference === value,
    onSelect: () => {
      colorMode.preference = value;
    },
  }))
);
</script>

<template>
  <UDropdownMenu :items="items" :content="{ align: 'end' }">
    <button
      type="button"
      aria-label="Changer de thème"
      class="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-raised"
    >
      <UIcon
        :name="colorMode.value === 'light' ? 'i-lucide-sun' : 'i-lucide-moon'"
        class="size-5"
      />
    </button>
  </UDropdownMenu>
</template>
