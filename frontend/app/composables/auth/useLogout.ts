/**
 * Composable gérant la déconnexion de l'utilisateur.
 * 
 * Fournit une méthode pour déconnecter l'utilisateur, afficher une notification
 * et rediriger vers la page d'accueil.
 * 
 * @returns Objet contenant le handler de déconnexion
 * 
 * @example
 * ```vue
 * <script setup>
 * const { onClickLogoutButton } = useLogout()
 * </script>
 * 
 * <template>
 *   <UButton @click="onClickLogoutButton">Se déconnecter</UButton>
 * </template>
 * ```
 */
export const useLogout = () => {
    const auth = useAuthStore()
    const toast = useToast()
    const router = useRouter()
    const { clearCategories } = useCategoryManager()
    const { clearPlaylist } = useSelectedPlaylist()

    /**
     * Gestionnaire du clic sur le bouton de déconnexion.
     * 
     * Déconnecte l'utilisateur, efface ses catégories et sa playlist en mémoire
     * (pour ne pas les montrer à l'utilisateur suivant), affiche un toast de
     * confirmation et redirige vers la page d'accueil.
     */
    async function onClickLogoutButton() {
        await auth.logout()
        clearCategories()
        clearPlaylist()
        clearNuxtData(['spotifyPlaylists', 'youtubePlaylists'])

        toast.add({ title: 'Déconnexion réussie', description: 'À bientôt !', color: 'success' })
        router.push("/")
    }

    return {
        onClickLogoutButton
    }
}