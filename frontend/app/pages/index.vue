<!--
  Page d'accueil de l'application.
  
  Présente wMusicSort et adapte ses boutons à l'état d'authentification.
  
  Fonctionnalités :
  - Exemple de playlist triée, avec deux jeux de catégories
  - Les trois étapes du tri
  - Services musicaux disponibles et à venir
  - Pré-rendu statique (SSG)
-->
<script setup lang="ts">
const { musicApps } = useMusicApps();

const availableApps = computed(() =>
  musicApps.value.filter((app) => !app.isCommingSoon && !app.isUnavailable)
);
const otherApps = computed(() =>
  musicApps.value.filter((app) => app.isCommingSoon || app.isUnavailable)
);

const exampleCategories = [
  { name: "Road trip", color: "bg-pile-yellow" },
  { name: "Rap", color: "bg-pile-pink" },
  { name: "Dimanche", color: "bg-pile-sky" },
  { name: "Techno", color: "bg-pile-lime" },
  { name: "Rupture", color: "bg-pile-lilac" },
];

useHead({
  title: "L’IA range tes playlists dans tes catégories",
});
</script>

<template>
  <div class="overflow-x-clip">
    <!-- Présentation -->
    <section class="on-dark border-b-2 border-ink bg-berry-600 text-white dark:bg-berry-700">
      <div
        class="mx-auto grid max-w-7xl grid-cols-1 items-center gap-14 px-4 pt-12 pb-14 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:gap-10 lg:py-16"
      >
        <div>
          <h1
            class="max-w-3xl font-display text-[clamp(2.5rem,6.5vw,5rem)] leading-[0.98] text-balance"
          >
            L’IA range tes playlists dans tes catégories
          </h1>
          <p class="mt-6 max-w-xl text-lg text-pretty sm:text-xl">
            Choisis une playlist et donne tes catégories&nbsp;: genres, humeurs, moments…
            L’IA place chaque titre dans celle qui lui va le mieux.
          </p>
          <div class="mt-8 flex flex-wrap gap-3">
            <HomeCallToAction />
            <BrandButton to="/#how" tone="plain" size="lg">
              Comment ça marche
            </BrandButton>
          </div>
        </div>

        <HomeSortingDemo />
      </div>
    </section>

    <!-- Étapes -->
    <section
      id="how"
      class="border-b-2 border-ink bg-pile-yellow dark:bg-page"
    >
      <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
        <h2
          class="font-display text-4xl leading-none sm:text-6xl dark:text-pile-yellow"
        >
          Trois étapes et c’est trié
        </h2>

        <ol class="mt-10 grid gap-5 md:grid-cols-3">
          <li class="panel flex flex-col overflow-hidden">
            <div
              class="flex h-52 items-center justify-center border-b-2 border-ink bg-pile-sky"
            >
              <div class="grid grid-cols-4 gap-2">
                <BrandFace
                  v-for="position in 8"
                  :key="position"
                  :seed="`cover-${position}`"
                  :class="[
                    'w-14 rounded-xl border-2 border-ink',
                    position === 3 ? 'ring-4 ring-pile-yellow' : '',
                  ]"
                />
              </div>
            </div>
            <div class="p-6">
              <h3 class="font-display text-2xl">Choisis une playlist</h3>
              <p class="mt-2">
                Connecte ton compte musical et prends une de tes playlists, titres
                aimés compris.
              </p>
            </div>
          </li>

          <li class="panel flex flex-col overflow-hidden">
            <div
              class="flex h-52 flex-wrap content-center items-center justify-center gap-2 border-b-2 border-ink bg-berry-600 px-6"
            >
              <span
                v-for="category in exampleCategories"
                :key="category.name"
                :class="[
                  'rounded-xl border-2 border-ink px-4 py-2 font-bold text-ink',
                  category.color,
                ]"
              >
                {{ category.name }}
              </span>
            </div>
            <div class="p-6">
              <h3 class="font-display text-2xl">Crée tes catégories</h3>
              <p class="mt-2">
                Genres, humeurs, moments de la journée : une catégorie, c’est ce
                que tu veux.
              </p>
            </div>
          </li>

          <li class="panel flex flex-col overflow-hidden">
            <div
              class="flex h-52 flex-col justify-center gap-2 border-b-2 border-ink bg-pile-lime px-6"
              aria-hidden="true"
            >
              <div
                v-for="category in exampleCategories.slice(0, 3)"
                :key="category.name"
                class="flex items-center gap-3 rounded-xl border-2 border-ink bg-white p-1.5 text-ink"
              >
                <BrandFace
                  :seed="`result-${category.name}`"
                  class="size-9 rounded-lg border-2 border-ink"
                />
                <span class="h-2.5 flex-1 rounded-full bg-ink/20"></span>
                <span
                  :class="[
                    'w-24 rounded-lg border-2 border-ink py-0.5 text-center text-sm font-bold',
                    category.color,
                  ]"
                >
                  {{ category.name }}
                </span>
              </div>
            </div>
            <div class="p-6">
              <h3 class="font-display text-2xl">Vérifie le résultat</h3>
              <p class="mt-2">
                L’IA peut se tromper. Elle te signale les titres sur lesquels elle
                hésite, tu changes leur catégorie en un clic, puis tu crées tes
                playlists.
              </p>
            </div>
          </li>
        </ol>
      </div>
    </section>

    <!-- Services musicaux -->
    <section class="border-b-2 border-ink bg-panel">
      <div
        class="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:py-24"
      >
        <div>
          <h2 class="font-display text-4xl leading-none sm:text-6xl">
            Compatible avec
            {{ availableApps.map((app) => app.name).join(" et ") }}
          </h2>
          <p class="mt-5 max-w-lg text-lg">
            wMusicSort peut créer de nouvelles playlists si tu le demandes, mais ne
            modifie pas les tiennes. Les titres et
            les noms d’artistes sont envoyés à Google Gemini pour être triés.
          </p>
          <div class="mt-8">
            <HomeCallToAction />
          </div>
        </div>

        <ul class="content-center divide-y-2 divide-ink border-y-2 border-ink">
          <li
            v-for="app in [...availableApps, ...otherApps]"
            :key="app.name"
            class="flex items-center gap-3 py-3"
          >
            <UIcon :name="app.icon" class="size-6 shrink-0" />
            <span class="font-bold">{{ app.name }}</span>
            <span class="ml-auto text-right text-muted">{{
              app.isUnavailable
                ? "Temporairement indisponible"
                : app.isCommingSoon
                ? "Bientôt"
                : "Disponible"
            }}</span>
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>
