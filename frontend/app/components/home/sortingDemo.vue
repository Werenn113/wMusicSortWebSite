<!--
  Démonstration jouable de la page d'accueil.
  
  Le visiteur range quelques morceaux d'exemple en touchant une catégorie.
  Les morceaux sont inventés et rien n'est envoyé au backend.
-->
<script setup lang="ts">
const samples = [
  { title: "Tram de minuit", artist: "Les Renards", seed: "tram-7", tone: "bg-berry-600 text-white" },
  { title: "Volcan de sucre", artist: "Lola Mint", seed: "volcano-1", tone: "bg-pile-teal text-ink" },
  { title: "Couloir bleu", artist: "Ascenseur 12", seed: "corridor-3", tone: "bg-pile-lilac text-ink" },
  { title: "Coup de lune", artist: "DJ Parasol", seed: "moon-12", tone: "bg-pile-orange text-ink" },
  { title: "Sept dents", artist: "Grande Molaire", seed: "teeth-5", tone: "bg-pile-sky text-ink" },
];

const piles = [
  { name: "Rock", color: "bg-pile-red" },
  { name: "Pop", color: "bg-pile-pink" },
  { name: "Jazz", color: "bg-pile-sky" },
  { name: "Électro", color: "bg-pile-lime" },
];

const index = ref(0);
const counts = ref(piles.map(() => 0));
const turn = ref(1);

const current = computed(() => samples[index.value % samples.length]!);
const next = computed(() => samples[(index.value + 1) % samples.length]!);

const sort = (pileIndex: number) => {
  // La carte part du côté de la catégorie touchée
  turn.value = pileIndex % 2 === 0 ? -1 : 1;
  counts.value[pileIndex]!++;
  index.value++;
};
</script>

<template>
  <div class="mx-auto w-full max-w-72 sm:max-w-80">
    <div
      class="relative"
      :style="{ '--deal-to': `${turn * 70}%`, '--deal-turn': `${turn * 16}deg` }"
    >
      <!-- Le reste du paquet -->
      <div
        :class="[
          'absolute inset-0 rotate-8 rounded-3xl border-3 border-ink',
          next.tone,
        ]"
      ></div>
      <div
        class="absolute inset-0 -rotate-5 rounded-3xl border-3 border-ink bg-pile-yellow"
      ></div>
      <Transition name="deal" mode="out-in">
        <DeckMusicCard
          :key="index"
          :title="current.title"
          :artist="current.artist"
          :seed="current.seed"
          :tone="current.tone"
          class="relative"
        />
      </Transition>
    </div>

    <div class="mt-8 grid grid-cols-2 gap-2">
      <button
        v-for="(pile, pileIndex) in piles"
        :key="pile.name"
        type="button"
        :class="[
          'flex min-h-12 cursor-pointer items-center justify-between gap-2 rounded-xl border-2 border-ink px-4 font-bold text-ink transition hover:-translate-y-0.5 active:scale-96',
          pile.color,
        ]"
        @click="sort(pileIndex)"
      >
        {{ pile.name }}
        <span class="tabular-nums">{{ counts[pileIndex] }}</span>
      </button>
    </div>
    <p class="mt-3 text-center text-sm">
      Essaie : choisis une pile pour ce titre inventé.
    </p>
  </div>
</template>
