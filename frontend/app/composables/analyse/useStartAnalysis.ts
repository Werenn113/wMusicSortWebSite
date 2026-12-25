/** Nombre de titres envoyés par requête, égal à la taille d'un lot côté backend */
const BATCH_SIZE = 50

/** Raison d'un tri incomplet : IA surchargée, limite de tris atteinte, session expirée, arrêt demandé, ou autre */
export type AnalysisError = 'busy' | 'limit' | 'session' | 'stopped' | 'failed'

/** Statuts HTTP du backend, traduits en raison à afficher */
const ERRORS_BY_STATUS: Record<number, AnalysisError> = {
    401: 'session',
    429: 'limit',
    503: 'busy'
}

/**
 * Composable gérant l'analyse de la playlist sélectionnée par l'IA.
 *
 * Envoie les titres au backend par lots, pour afficher une vraie progression
 * et garder les titres déjà triés si un lot échoue.
 *
 * @returns État de l'analyse et fonctions pour la lancer et l'arrêter
 */
export const useStartAnalysis = () => {
    const { categories } = useCategoryManager();
    const { selectedTracks, updateTrackGenre } = useSelectedPlaylist();

    /** Indique si une analyse est en cours */
    const isLoading = ref(false);

    /** Nombre de titres traités par l'IA, y compris lors d'une analyse précédente */
    const processedCount = ref(0)

    /** Raison de l'échec de la dernière analyse, null si elle a abouti */
    const error = ref<AnalysisError | null>(null)

    /** Catégories de la dernière analyse, vide si la playlist n'a pas été analysée */
    const analysedCategories = ref<string[]>([])

    /** Indique si le résultat affiché correspond aux catégories actuelles */
    const isUpToDate = computed(() =>
        analysedCategories.value.length > 0
        && analysedCategories.value.length === categories.value.length
        && categories.value.every(({ name }) => analysedCategories.value.includes(name))
    )

    let controller: AbortController | null = null

    /**
     * Arrête l'analyse en cours. Les titres déjà triés sont gardés.
     */
    const stopAnalysis = () => {
        if (!controller) return

        controller.abort()
        controller = null
        isLoading.value = false
        error.value = 'stopped'
    }

    /**
     * Arrête l'analyse et oublie son résultat (quand la playlist change).
     */
    const resetAnalysis = () => {
        stopAnalysis()
        processedCount.value = 0
        error.value = null
        analysedCategories.value = []
    }

    /**
     * Lance l'analyse. Si les catégories n'ont pas changé, seuls les titres
     * qui n'ont pas encore été triés sont envoyés.
     */
    const startAnalysis = async () => {
        if (!isUpToDate.value) {
            resetAnalysis()
            // Les scores de l'analyse précédente ne correspondent plus aux catégories
            selectedTracks.value.forEach(({ id }) => updateTrackGenre(id, []))
        }
        error.value = null

        const current = new AbortController()
        controller = current
        isLoading.value = true

        const names = categories.value.map(({ name }) => name)
        analysedCategories.value = names

        const tracks = selectedTracks.value
            .filter((track) => !track.categories?.length)
            .map(({ id, name, artists }) => ({ id, name, artists }))
        processedCount.value = selectedTracks.value.length - tracks.length

        try {
            for (let i = 0; i < tracks.length; i += BATCH_SIZE) {
                const batch = tracks.slice(i, i + BATCH_SIZE)
                const result = await $fetch<GeminiClassifiedTrack[]>("/api/ai/class", {
                    method: "POST",
                    credentials: "include",
                    signal: current.signal,
                    body: { categories: names, tracks: batch },
                });

                // L'analyse a été arrêtée pendant la réception
                if (controller !== current) return

                result.forEach((track) => updateTrackGenre(track.id, track.categories));
                processedCount.value += batch.length
            }
        } catch (reason) {
            if (controller !== current) return

            // Les lots déjà classés sont gardés en base : relancer ne reprend que le reste
            const status = (reason as { status?: number }).status
            error.value = ERRORS_BY_STATUS[status ?? 0] ?? 'failed'
        } finally {
            if (controller === current) {
                controller = null
                isLoading.value = false;
            }
        }
    };

    onScopeDispose(stopAnalysis)

    return {
        isLoading,
        processedCount,
        error,
        analysedCategories,
        isUpToDate,
        startAnalysis,
        stopAnalysis,
        resetAnalysis,
    };
};
