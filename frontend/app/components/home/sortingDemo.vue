<!--
  Exemple de playlist triée, sur la page d'accueil.
  
  Le visiteur change de catégories et voit les mêmes titres rangés autrement.
  Les titres et les scores sont inventés, et rien n'est envoyé au backend.
-->
<script setup lang="ts">
const tracks = [
  { title: "Tram de minuit", artist: "Les Renards", seed: "tram-7" },
  { title: "Volcan de sucre", artist: "Lola Mint", seed: "volcano-1" },
  { title: "Couloir bleu", artist: "Ascenseur 12", seed: "corridor-3" },
  { title: "Coup de lune", artist: "DJ Parasol", seed: "moon-12" },
  { title: "Sept dents", artist: "Grande Molaire", seed: "teeth-5" },
];

/** Pour chaque jeu de catégories, celle de chaque titre, dans le même ordre */
const examples = [
  {
    label: "Par genre",
    results: [
      { name: "Rock", confidence: 91, color: "bg-pile-red" },
      { name: "Pop", confidence: 88, color: "bg-pile-pink" },
      { name: "Jazz", confidence: 94, color: "bg-pile-sky" },
      { name: "Électro", confidence: 86, color: "bg-pile-lime" },
      { name: "Rock", confidence: 72, color: "bg-pile-red" },
    ],
  },
  {
    label: "Par moment",
    results: [
      { name: "Route", confidence: 84, color: "bg-pile-yellow" },
      { name: "Soirée", confidence: 79, color: "bg-pile-lilac" },
      { name: "Dimanche", confidence: 90, color: "bg-pile-mint" },
      { name: "Soirée", confidence: 93, color: "bg-pile-lilac" },
      { name: "Sport", confidence: 81, color: "bg-pile-orange" },
    ],
  },
];

const selected = ref(0);
const results = computed(() => examples[selected.value]!.results);
</script>

<template>
  <div class="mx-auto w-full max-w-lg">
    <div class="panel overflow-hidden text-content">
      <div class="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5">
        <p class="font-display text-2xl">Ma playlist</p>
        <div
          role="group"
          aria-label="Catégories de l’exemple"
          class="flex rounded-full border-2 border-ink p-0.5"
        >
          <button
            v-for="(example, position) in examples"
            :key="example.label"
            type="button"
            :aria-pressed="selected === position"
            :class="[
              'min-h-10 cursor-pointer rounded-full px-3 text-sm font-bold sm:px-4',
              selected === position ? 'bg-content text-page' : 'hover:bg-raised',
            ]"
            @click="selected = position"
          >
            {{ example.label }}
          </button>
        </div>
      </div>

      <ul class="divide-y divide-raised border-t-2 border-ink">
        <li
          v-for="(track, position) in tracks"
          :key="track.seed"
          class="flex items-center gap-3 px-4 py-2.5 sm:px-5"
        >
          <BrandFace
            :seed="track.seed"
            class="size-12 shrink-0 rounded-lg border-2 border-ink"
          />
          <div class="min-w-0 flex-1">
            <p class="truncate font-bold">{{ track.title }}</p>
            <p class="truncate text-sm text-muted">{{ track.artist }}</p>
          </div>
          <span class="text-sm text-muted tabular-nums max-sm:hidden">
            {{ results[position]!.confidence }}&nbsp;%
          </span>
          <span
            :class="[
              'w-24 shrink-0 truncate rounded-xl border-2 border-ink px-2 py-1.5 text-center font-bold text-ink transition-colors duration-300',
              results[position]!.color,
            ]"
          >
            {{ results[position]!.name }}
          </span>
        </li>
      </ul>
    </div>
    <p class="mt-3 text-center text-sm">
      Exemple avec des titres inventés.
      <span class="max-sm:hidden">Le pourcentage est la certitude de l’IA.</span>
    </p>
  </div>
</template>
