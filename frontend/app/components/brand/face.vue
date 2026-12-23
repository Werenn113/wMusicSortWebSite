<!--
  Personnage dessiné en aplats, propre à wMusicSort.
  
  Les couleurs, la coiffure, les yeux et la bouche dépendent de "seed" :
  un même morceau a toujours le même personnage. Sert d'image aux cartes
  et aux playlists qui n'ont pas de pochette.
  
  Props :
  - seed : Texte dont dépend le personnage (ex: id d'un morceau)
-->
<script setup lang="ts">
const props = defineProps<{
  seed: string;
}>();

// [fond, peau, cheveux, vêtement]
const palettes = [
  ["#fff4e6", "#c2186b", "#e23322", "#118a78"],
  ["#ffd02e", "#6cc4df", "#1d0712", "#e23322"],
  ["#86d3ea", "#ff8a3d", "#7a1fa2", "#ffd02e"],
  ["#ff9cc8", "#8bbf2a", "#ffd02e", "#2f6fd0"],
  ["#118a78", "#a8ebc3", "#ff7a3d", "#ff9cc8"],
  ["#c9a8ff", "#2f6fd0", "#1d0712", "#b4dc3c"],
  ["#ff7a66", "#86d3ea", "#2f4fb5", "#1d0712"],
  ["#b4dc3c", "#9a5cd6", "#ff6fa8", "#fff4e6"],
] as const;

const traits = computed(() => {
  let hash = 2166136261;
  for (const char of props.seed) {
    hash = Math.imul(hash ^ char.codePointAt(0)!, 16777619);
  }
  // Mélange les bits pour que deux ids proches donnent deux personnages différents
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
  hash = (hash ^ (hash >>> 13)) >>> 0;

  const pick = (count: number) => {
    const value = hash % count;
    hash = Math.floor(hash / count);
    return value;
  };

  const [ground, skin, hair, top] = palettes[pick(palettes.length)]!;
  return {
    ground,
    skin,
    hair,
    top,
    hairStyle: pick(5),
    eyes: pick(4),
    mouth: pick(4),
    accessory: pick(3),
  };
});
</script>

<template>
  <svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="200" height="200" :fill="traits.ground" />

    <!-- Cheveux derrière la tête -->
    <g :fill="traits.hair">
      <path
        v-if="traits.hairStyle === 0"
        d="M100 22c-42-10-56 26-56 62 0 30-14 44-10 72h132c4-28-10-42-10-72 0-36-14-72-56-62Z"
      />
      <g v-else-if="traits.hairStyle === 1">
        <circle cx="62" cy="62" r="30" />
        <circle cx="100" cy="42" r="34" />
        <circle cx="138" cy="62" r="30" />
        <circle cx="52" cy="96" r="24" />
        <circle cx="148" cy="96" r="24" />
      </g>
      <path
        v-else-if="traits.hairStyle === 2"
        d="M86 60 78 12l18 14 6-22 14 20 18-12-8 52Z"
      />
      <path
        v-else-if="traits.hairStyle === 3"
        d="M50 100c-8-52 16-74 54-72 30 0 52 16 50 46 24 6 34 40 20 76-16-8-26-24-26-50Z"
      />
    </g>

    <!-- Buste, cou et tête -->
    <path d="M18 200c2-34 26-46 58-48h48c32 2 56 14 58 48Z" :fill="traits.top" />
    <path d="M80 118h40v36c0 24-40 24-40 0Z" :fill="traits.skin" />
    <path
      d="M100 36c30 0 44 22 44 52 0 32-18 54-44 54s-44-22-44-54c0-30 14-52 44-52Z"
      :fill="traits.skin"
    />

    <!-- Frange -->
    <path
      v-if="traits.hairStyle !== 2"
      d="M56 84c-2-34 16-52 46-52 28 0 44 16 42 50-14-4-24-12-30-24-12 16-34 24-58 26Z"
      :fill="traits.hair"
    />

    <!-- Yeux -->
    <g v-if="traits.eyes === 0" fill="#fff">
      <path d="M66 88c12 0 22 4 28 14-14 4-25-2-28-14Z" />
      <path d="M134 88c-12 0-22 4-28 14 14 4 25-2 28-14Z" />
    </g>
    <g v-else-if="traits.eyes === 1">
      <ellipse cx="80" cy="96" rx="11" ry="14" fill="#fff" />
      <ellipse cx="120" cy="96" rx="11" ry="14" fill="#fff" />
      <circle cx="83" cy="99" r="6" fill="#1d0712" />
      <circle cx="117" cy="99" r="6" fill="#1d0712" />
    </g>
    <g
      v-else-if="traits.eyes === 2"
      fill="none"
      stroke="#1d0712"
      stroke-width="6"
      stroke-linecap="round"
    >
      <path d="M69 99c5-9 17-9 22 0M109 99c5-9 17-9 22 0" />
    </g>
    <path
      v-else
      d="M60 86h80v8c0 22-32 22-37 4h-6c-5 18-37 18-37-4Z"
      fill="#1d0712"
    />

    <!-- Bouche -->
    <g fill="none" stroke="#1d0712" stroke-width="6" stroke-linecap="round">
      <path v-if="traits.mouth === 0" d="M86 121c8 7 20 7 28 0" />
      <path v-else-if="traits.mouth === 1" d="M88 125c7-6 17-6 24 0" />
      <path v-else-if="traits.mouth === 2" d="M90 122h20" />
      <ellipse
        v-else
        cx="100"
        cy="123"
        rx="8"
        ry="9"
        fill="#1d0712"
        stroke="none"
      />
    </g>

    <!-- Casque audio -->
    <g v-if="traits.accessory === 0">
      <path
        d="M52 92c0-80 96-80 96 0"
        fill="none"
        stroke="#1d0712"
        stroke-width="9"
      />
      <rect x="40" y="80" width="20" height="38" rx="10" fill="#1d0712" />
      <rect x="140" y="80" width="20" height="38" rx="10" fill="#1d0712" />
    </g>
  </svg>
</template>
