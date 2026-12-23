/**
 * Composable gérant l'analyse de la playlist sélectionnée par l'IA.
 *
 * Envoie les morceaux et les catégories au backend, puis range les scores
 * reçus dans les tracks affichées. Prévient l'utilisateur en cas d'échec.
 *
 * @returns État de l'analyse et fonction pour la lancer
 */
export const useStartAnalysis = () => {
    const { categories } = useCategoryManager();
    const { selectedTracks, updateTrackGenre } = useSelectedPlaylist();
    const toast = useToast();

    /** Indique si une analyse est en cours */
    const isLoading = ref(false);

    /** Indique si la playlist affichée a été analysée avec succès */
    const isFinish = ref(false)

    // Une autre playlist n'a pas encore été analysée
    watch(selectedTracks, () => {
        isFinish.value = false
    })

    const startAnalysis = async () => {
        const analysedTracks = selectedTracks.value;
        isLoading.value = true;
        isFinish.value = false

        try {
            const result = await $fetch<GeminiClassifiedTrack[]>("/api/ai/class", {
                method: "POST",
                credentials: "include",
                body: {
                    categories: categories.value.map((cat) => cat.name),
                    tracks: analysedTracks.map(({ id, name, artists }) => ({ id, name, artists })),
                },
            });

            // L'utilisateur a changé de playlist pendant l'analyse
            if (selectedTracks.value !== analysedTracks) return

            result.forEach((classifiedTrack) => {
                updateTrackGenre(classifiedTrack.id, classifiedTrack.categories);
            });

            const missing = analysedTracks.length - result.length
            if (missing > 0) {
                toast.add({
                    title: "Tri incomplet",
                    description: `Non triés : ${formatTrackCount(missing)}. Relance le tri pour réessayer.`,
                    color: "warning",
                });
            }
            isFinish.value = result.length > 0
        } catch (error) {
            // Les lots déjà classés sont gardés en base : relancer ne reprend que le reste
            const isAiBusy = (error as { status?: number }).status === 503
            toast.add({
                title: isAiBusy ? "L'IA est surchargée" : "Le tri a échoué",
                description: isAiBusy
                    ? "Réessaie dans quelques minutes. Les titres déjà triés sont gardés."
                    : "Les titres n'ont pas pu être triés. Réessaie.",
                color: "error",
            });
        } finally {
            isLoading.value = false;
        }
    };

    return {
        isLoading,
        isFinish,
        startAnalysis,
    };
};
