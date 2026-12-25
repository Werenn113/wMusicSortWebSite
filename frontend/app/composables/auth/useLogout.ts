/**
 * Composable gérant la déconnexion de l'utilisateur.
 * 
 * Fournit les méthodes pour déconnecter l'utilisateur (de cet appareil ou de tous),
 * afficher une notification et rediriger vers la page d'accueil.
 * 
 * @returns Objet contenant les handlers de déconnexion et la fonction qui quitte la session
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
    const creation = useState<PlaylistCreation | null>('playlistCreation')

    /**
     * Gestionnaire du clic sur le bouton de déconnexion.
     * 
     * Déconnecte l'utilisateur de cet appareil.
     */
    async function onClickLogoutButton() {
        await auth.logout()
        leaveSession('Déconnexion réussie', 'À bientôt !')
    }

    /**
     * Gestionnaire du bouton qui déconnecte l'utilisateur de tous ses appareils.
     */
    async function onClickLogoutAllButton() {
        try {
            await auth.logoutAll()
            leaveSession('Appareils déconnectés', 'Reconnecte-toi pour continuer.')
        } catch {
            toast.add({ title: 'Erreur', description: "Tes appareils n'ont pas pu être déconnectés.", color: 'error' })
        }
    }

    /**
     * Efface les catégories et la playlist en mémoire (pour ne pas les montrer
     * à l'utilisateur suivant), affiche un toast et redirige vers l'accueil.
     * 
     * @param title - Titre du toast
     * @param description - Texte du toast
     */
    function leaveSession(title: string, description: string) {
        clearCategories()
        clearPlaylist()
        // Celle qui est inachevée reste dans le navigateur, et ne revient qu'à cet utilisateur
        creation.value = null
        clearNuxtData(['spotifyPlaylists', 'youtubePlaylists'])

        toast.add({ title, description, color: 'success' })
        router.push("/")
    }

    return {
        onClickLogoutButton,
        onClickLogoutAllButton,
        leaveSession
    }
}