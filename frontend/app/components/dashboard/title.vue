<script setup lang="ts">
const authStore = useAuthStore();
</script>

<template>
  <div class="overflow-hidden border-b-2 border-ink bg-berry-600 text-white dark:bg-berry-700">
    <div
      class="mx-auto flex max-w-7xl items-end justify-between gap-6 px-4 sm:px-6"
    >
      <div class="min-w-0 py-10 sm:py-14">
        <h1
          class="font-display text-4xl leading-none wrap-anywhere sm:text-6xl"
        >
          Salut {{ authStore.user?.username }}&nbsp;!
        </h1>
        <p class="mt-3 text-lg">On trie quelle playlist aujourd’hui&nbsp;?</p>
      </div>
      <!-- Carte de l'utilisateur, qui dépasse du bandeau -->
      <div
        class="-mb-10 w-40 shrink-0 translate-y-2 rotate-6 self-end rounded-3xl border-3 border-ink bg-pile-yellow p-3 pb-10 max-sm:hidden"
      >
        <BrandFace
          :seed="authStore.user?.username ?? ''"
          class="w-full rounded-2xl border-3 border-ink"
        />
      </div>
    </div>
  </div>
</template>
