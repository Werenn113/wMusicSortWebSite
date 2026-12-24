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

    /** Indique si la fenêtre de connexion est ouverte */
    const isConnecting = ref(false)

    /**
     * Ouvre la popup de connexion Google et signale un échec éventuel une fois fermée.
     *
     * @param onConnected - Appelé une fois le compte relié
     * @param canCreate - Demande aussi le droit de créer des playlists
     */
    function youtubeConnection(onConnected: () => void, canCreate = false) {
        if (isConnecting.value) return

        const popup = window.open(`http://127.0.0.1:3333/youtube/link${canCreate ? '?acces=creation' : ''}`, 'youtube_oauth', 'width=600,height=800')

        if (!popup) {
            toast.add({ title: 'Fenêtre bloquée', description: "Autorise les fenêtres pop-up pour ce site, puis réessaie.", color: 'error' })
            return
        }

        isConnecting.value = true
        const interval = setInterval(async () => {
            if (!popup.closed) return

            clearInterval(interval)
            await authStore.checkYoutubeConnection()

            isConnecting.value = false

            if (authStore.isYoutubeConnected) {
                onConnected()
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
        isConnecting,
        youtubeConnection,
        youtubeDisconnection
    }
}
