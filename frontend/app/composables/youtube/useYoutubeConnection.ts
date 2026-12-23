/**
 * Composable gérant la connexion et la déconnexion du compte YouTube Music.
 *
 * La connexion ouvre une popup vers Google, surveille sa fermeture,
 * puis vérifie l'état de connexion auprès du backend.
 *
 * @returns API pour gérer la connexion YouTube Music
 */
export const useYoutubeConnection = () => {
    const toast = useToast()
    const authStore = useAuthStore()

    /**
     * Ouvre la popup de connexion Google et affiche le résultat une fois fermée.
     */
    function youtubeConnection() {
        const popup = window.open('http://127.0.0.1:3333/youtube/link', 'youtube_oauth', 'width=600,height=800')

        if (!popup) {
            toast.add({ title: 'Erreur', description: "La fenêtre de connexion a été bloquée par le navigateur.", color: 'error' })
            return
        }

        const interval = setInterval(async () => {
            if (!popup.closed) return

            clearInterval(interval)
            await authStore.checkYoutubeConnection()

            if (authStore.isYoutubeConnected) {
                toast.add({ title: 'Compte connecté', description: 'Ton compte YouTube Music est relié.', color: 'success' })
            } else {
                toast.add({ title: 'Échec', description: 'La connexion à YouTube Music a échoué ou a été annulée.', color: 'error' })
            }
        }, 1000)
    }

    /**
     * Supprime la liaison avec le compte YouTube Music.
     */
    async function youtubeDisconnection() {
        try {
            await $fetch('/api/youtube/logout', { method: 'POST', credentials: 'include' })
            authStore.isYoutubeConnected = false
            clearNuxtData('youtubePlaylists')
            toast.add({ title: 'Compte déconnecté', description: "Ton compte YouTube Music n'est plus relié.", color: 'success' })
        } catch {
            toast.add({ title: 'Erreur', description: 'La déconnexion de YouTube Music a échoué.', color: 'error' })
        }
    }

    return {
        youtubeConnection,
        youtubeDisconnection
    }
}
