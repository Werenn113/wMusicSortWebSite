/**
 * Composable gérant la liste des catégories musicales.
 * 
 * Fournit les fonctionnalités d'ajout et de suppression de catégories
 * avec attribution automatique de couleurs.
 * 
 * @returns API pour gérer les catégories
 * 
 * @example
 * ```typescript
 * const { categories, addCategory, removeCategory } = useCategoryManager()
 * 
 * addCategory('Rock')
 * addCategory('Jazz')
 * removeCategory('Rock')
 * ```
 */
export const useCategoryManager = () => {
    /** Liste réactive des catégories créées - partagée globalement */
    const categories = useState<Category[]>('categories', () => []);

    /**
     * Catégories choisies à la main, par id de track - partagées globalement.
     * Gardées en mémoire seulement : elles sont perdues au rechargement de la page.
     */
    const manualCategories = useState<Record<string, string>>('manualCategories', () => ({}));

    /**
     * Classes Tailwind de couleurs disponibles pour les catégories.
     * Elles sont définies dans assets/css/main.css.
     */
    const colorClasses = [
        "bg-pile-pink",
        "bg-pile-yellow",
        "bg-pile-sky",
        "bg-pile-lime",
        "bg-pile-red",
        "bg-pile-lilac",
        "bg-pile-teal",
        "bg-pile-orange",
        "bg-pile-mint",
        "bg-pile-blue",
        "bg-pile-sand",
        "bg-pile-magenta",
    ];

    /**
     * Ajoute une nouvelle catégorie avec une couleur automatiquement assignée.
     * 
     * La première couleur libre est choisie. Quand les 12 couleurs sont prises,
     * elles sont réutilisées en cycle.
     * 
     * @param categoryName - Nom de la catégorie à ajouter
     */
    const addCategory = (categoryName: string) => {
        categories.value.push({
            name: categoryName,
            color:
                colorClasses.find((color) => !categories.value.some((c) => c.color === color)) ||
                colorClasses[categories.value.length % colorClasses.length] ||
                "bg-white",
        });
    };

    /**
     * Supprime une catégorie de la liste.
     * 
     * @param categoryName - Nom exact de la catégorie à supprimer
     */
    const removeCategory = (categoryName: string) => {
        categories.value = categories.value.filter((c) => c.name !== categoryName);
    };


    /**
     * Supprime toutes les catégories et les choix faits à la main (à la déconnexion).
     */
    const clearCategories = () => {
        categories.value = [];
        manualCategories.value = {};
    };

    /**
     * Donne la classe de couleur d'une catégorie.
     * Les catégories renvoyées par l'analyse n'ont pas de couleur.
     * Toutes ces couleurs sont claires : le texte posé dessus doit être en text-ink.
     * 
     * @param categoryName - Nom de la catégorie
     */
    const getCategoryColor = (categoryName: string): string =>
        categories.value.find((c) => c.name === categoryName)?.color ?? 'bg-white';

    const getBestCategory = (categoryList?: readonly Category[]) => {
        const categoriesToUse = categoryList || categories.value;
        if (!categoriesToUse || categoriesToUse.length === 0) return null;

        return categoriesToUse.reduce((best, current) => {
            const bestConfidence = best.confidence ?? 0;
            const currentConfidence = current.confidence ?? 0;
            return currentConfidence > bestConfidence ? current : best;
        });
    };

    /**
     * Enregistre la catégorie choisie à la main pour une track.
     * 
     * @param trackId - L'ID de la track
     * @param categoryName - Nom de la catégorie, ou une chaîne vide pour aucune
     */
    const setManualCategory = (trackId: string, categoryName: string) => {
        manualCategories.value[trackId] = categoryName;
    };

    /**
     * Donne la catégorie à afficher pour une track : celle choisie à la main,
     * sinon celle qui a le meilleur score. Un choix qui ne fait plus partie des
     * catégories analysées est ignoré.
     * 
     * @param trackId - L'ID de la track
     * @param categoryList - Les catégories de la track
     * @returns Nom de la catégorie, ou une chaîne vide si aucune
     */
    const getTrackCategory = (trackId: string, categoryList?: readonly Category[]): string => {
        const manual = manualCategories.value[trackId];
        if (manual === '' || categoryList?.some((c) => c.name === manual)) return manual ?? '';

        return getBestCategory(categoryList)?.name ?? '';
    };

    return {
        categories,
        addCategory,
        removeCategory,
        clearCategories,
        getBestCategory,
        getCategoryColor,
        setManualCategory,
        getTrackCategory
    }
}