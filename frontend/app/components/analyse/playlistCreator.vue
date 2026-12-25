<!--
  Étape finale : création des playlists triées dans YouTube Music.
  
  Props :
  - manager : État et fonctions de usePlaylistCreation
  - existingNames : Noms des playlists que l'utilisateur a déjà
  
  Events :
  - connect : Émis pour autoriser la création de playlists, ou relier à nouveau le compte
  - change : Émis pour trier une autre playlist
  
  Fonctionnalités :
  - Choix des catégories à créer, et du nom de chaque playlist
  - Nombre d'ajouts encore possibles aujourd'hui
  - Progression, arrêt et reprise, même un autre jour
  - Liens vers les playlists créées
-->
<script setup lang="ts">
const props = defineProps<{
  manager: ReturnType<typeof usePlaylistCreation>;
  existingNames: string[];
}>();

const emit = defineEmits<{
  connect: [];
  change: [];
}>();

/** Longueur maximale d'un nom de playlist sur YouTube */
const MAX_NAME_LENGTH = 150;

const { creation, isCreating, error, quota, totalCount, remainingCount } = props.manager;
const { selectedTracks, selectedPlaylistName } = useSelectedPlaylist();
const { categories, getTrackCategory, getCategoryColor, isUncertain } = useCategoryManager();

/** YouTube refuse les chevrons dans un nom */
const cleanName = (name: string) => name.replace(/[<>]/g, "").trim().slice(0, MAX_NAME_LENGTH);

const drafts = ref(
  categories.value
    .map(({ name }) => ({
      category: name,
      name: cleanName(name),
      isIncluded: true,
      tracks: selectedTracks.value.filter(
        ({ id, categories: scores }) => getTrackCategory(id, scores) === name
      ),
    }))
    .filter(({ tracks }) => tracks.length > 0)
);

const includedDrafts = computed(() => drafts.value.filter(({ isIncluded }) => isIncluded));
const uncertainCount = computed(
  () =>
    includedDrafts.value.flatMap(({ tracks }) => tracks).filter(({ id, categories: scores }) =>
      isUncertain(id, scores)
    ).length
);
/** Chaque playlist et chaque titre comptent pour un ajout */
const writeCount = computed(() =>
  includedDrafts.value.reduce((sum, { tracks }) => sum + tracks.length + 1, 0)
);

const normalizedExistingNames = computed(() => props.existingNames.map(stringNormalize));
const alreadyExists = (name: string) =>
  normalizedExistingNames.value.includes(stringNormalize(name.trim()));

const hasEmptyName = computed(() => includedDrafts.value.some(({ name }) => !cleanName(name)));

const resetTime = computed(() => {
  if (!quota.value) return "demain";
  const date = new Date(quota.value.resetAt);
  const time = date.toLocaleTimeString("fr-FR", { hour: "numeric", minute: "2-digit" });
  const isToday = date.toDateString() === new Date().toDateString();
  return `${isToday ? "aujourd’hui" : "demain"} à ${time}`;
});

const ERRORS = computed<Record<CreationError, string>>(() => ({
  quota: `YouTube n’accepte plus d’ajout pour le moment. Reviens ${resetTime.value} pour continuer.`,
  permission:
    "Autorise wMusicSort à créer des playlists dans ton compte. Il ne touchera pas à celles que tu as déjà.",
  reconnect: "Ta connexion à YouTube Music a expiré. Relie ton compte pour continuer.",
  channel: "Ton compte Google n’a pas encore de chaîne YouTube, et il en faut une pour créer des playlists.",
  session: "Ta session a expiré. Reconnecte-toi pour continuer.",
  stopped: "Tu as arrêté la création.",
  failed: "La création s’est interrompue.",
}));

const refusedTracks = computed(
  () =>
    creation.value?.playlists.flatMap(({ tracks, refusedIds }) =>
      tracks.filter(({ id }) => refusedIds.includes(id))
    ) ?? []
);

const create = () => {
  props.manager.startCreation(
    selectedPlaylistName.value,
    includedDrafts.value.map(({ name, tracks }) => ({ name: cleanName(name), tracks }))
  );
};

onMounted(props.manager.refreshQuota);
</script>

<template>
  <!-- Choix des playlists à créer -->
  <form v-if="!creation" class="panel" @submit.prevent="create">
    <ul class="divide-y divide-raised">
      <li
        v-for="draft in drafts"
        :key="draft.category"
        class="flex items-start gap-3 p-4 sm:px-6"
      >
        <label class="flex size-12 shrink-0 cursor-pointer items-center justify-center">
          <input
            v-model="draft.isIncluded"
            type="checkbox"
            :aria-label="`Créer la playlist ${draft.category}`"
            class="size-6 cursor-pointer accent-berry-600"
          />
        </label>
        <div class="min-w-0 flex-1">
          <input
            v-model="draft.name"
            type="text"
            :maxlength="MAX_NAME_LENGTH"
            :disabled="!draft.isIncluded"
            :aria-label="`Nom de la playlist ${draft.category}`"
            autocomplete="off"
            :class="[
              'min-h-12 w-full rounded-xl border-2 px-4 text-base font-bold',
              draft.isIncluded
                ? ['border-ink text-ink', getCategoryColor(draft.category)]
                : 'border-plum-300 bg-transparent text-muted dark:border-raised',
            ]"
          />
          <p class="mt-1 text-sm text-muted">
            {{ formatTrackCount(draft.tracks.length)
            }}<template v-if="draft.isIncluded && alreadyExists(draft.name)">
              · Tu as déjà une playlist à ce nom, une deuxième sera créée.
            </template>
          </p>
        </div>
      </li>
    </ul>

    <div class="space-y-4 border-t-2 border-ink p-4 sm:px-6">
      <p v-if="uncertainCount > 0" class="text-muted">
        L’IA hésite encore sur {{ formatTrackCount(uncertainCount) }}. Tu peux vérifier
        dans le résultat avant de continuer.
      </p>
      <p v-if="quota && writeCount > quota.remaining" class="font-semibold">
        <template v-if="quota.remaining === 0">{{ ERRORS.quota }}</template>
        <template v-else>
          YouTube limite les ajouts : il en reste {{ quota.remaining }} pour aujourd’hui, et il
          en faut {{ writeCount }}. La suite pourra reprendre {{ resetTime }}.
        </template>
      </p>
      <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
        <BrandButton
          type="submit"
          size="lg"
          :disabled="includedDrafts.length === 0 || hasEmptyName"
          class="max-sm:w-full"
        >
          {{
            includedDrafts.length > 1
              ? `Créer ${includedDrafts.length} playlists`
              : "Créer la playlist"
          }}
        </BrandButton>
        <p class="text-muted max-sm:w-full max-sm:text-center">
          {{ hasEmptyName ? "Donne un nom à chaque playlist." : "Toi seul pourras les voir." }}
        </p>
      </div>
    </div>
  </form>

  <!-- Création en cours -->
  <AnalyseProgress
    v-else-if="isCreating"
    :done="totalCount - remainingCount"
    :total="totalCount"
    label="Progression de la création"
    hint="YouTube ajoute les titres un par un. Garde cette page ouverte."
    @stop="props.manager.stopCreation"
  />

  <!-- Création terminée ou interrompue -->
  <div v-else class="space-y-5">
    <div
      v-if="remainingCount > 0"
      role="alert"
      class="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border-2 border-ink bg-pile-orange p-4 text-ink sm:px-6"
    >
      <p class="min-w-60 flex-1 font-semibold">
        {{ error ? ERRORS[error] : "La création n’est pas terminée." }}
        <span class="block font-normal">
          Pas encore rangés : {{ formatTrackCount(remainingCount) }} sur
          {{ totalCount.toLocaleString("fr-FR") }}.
        </span>
      </p>
      <BrandButton
        v-if="error === 'session'"
        :to="`/auth/login?redirect=${encodeURIComponent($route.fullPath)}`"
        external
        tone="yellow"
      >
        Me reconnecter
      </BrandButton>
      <BrandButton
        v-else-if="error === 'permission' || error === 'reconnect'"
        tone="yellow"
        @click="emit('connect')"
      >
        {{ error === "permission" ? "Autoriser" : "Relier mon compte" }}
      </BrandButton>
      <template v-else>
        <BrandButton
          v-if="error === 'channel'"
          to="https://www.youtube.com/create_channel"
          target="_blank"
          tone="plain"
        >
          Créer ma chaîne
        </BrandButton>
        <BrandButton
          tone="yellow"
          icon="i-lucide-rotate-cw"
          @click="props.manager.resumeCreation"
        >
          Continuer
        </BrandButton>
      </template>
    </div>

    <section aria-label="Playlists créées" class="panel overflow-hidden">
      <ul class="divide-y divide-raised">
        <li
          v-for="(playlist, position) in creation.playlists"
          :key="position"
          class="flex items-center gap-3 p-4 sm:px-6"
        >
          <div class="min-w-0 flex-1">
            <p class="truncate font-bold">{{ playlist.name }}</p>
            <p class="text-sm text-muted">
              {{
                playlist.id
                  ? `${playlist.addedIds.length} sur ${formatTrackCount(playlist.tracks.length)}`
                  : "Pas encore créée"
              }}
            </p>
          </div>
          <BrandButton
            v-if="playlist.url"
            :to="playlist.url"
            target="_blank"
            tone="plain"
            icon="i-lucide-external-link"
            :aria-label="`Ouvrir ${playlist.name} dans YouTube Music`"
          >
            Ouvrir
          </BrandButton>
        </li>
      </ul>
    </section>

    <details v-if="refusedTracks.length > 0" class="panel p-4 sm:px-6">
      <summary class="cursor-pointer font-semibold">
        YouTube a refusé {{ formatTrackCount(refusedTracks.length) }}
      </summary>
      <ul class="mt-2 text-sm text-muted">
        <li v-for="track in refusedTracks" :key="track.id" class="truncate py-1">
          {{ track.name }}
        </li>
      </ul>
    </details>

    <div class="flex flex-wrap gap-3">
      <BrandButton v-if="remainingCount === 0" @click="emit('change')">
        Trier une autre playlist
      </BrandButton>
      <BrandButton v-else tone="clear" @click="emit('change')">Finir plus tard</BrandButton>
    </div>
  </div>
</template>
