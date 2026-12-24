/**
 * Composable gérant la connexion OAuth Spotify via popup.
 * 
 * Ouvre une fenêtre popup pour le flux d'authentification Spotify OAuth 2.0,
 * surveille sa fermeture et vérifie l'état de connexion.
 * 
 * @returns API pour gérer la connexion Spotify
 * 
 * @example
 * ```vue
 * <script setup>
 * const { spotifyConnection } = useSpotifyLogin()
 * </script>
 * 
 * <template>
 *   <UButton @click="spotifyConnection">Connecter Spotify</UButton>
 * </template>
 * ```
 */
export const useSpotifyLogin = () => {
    const toast = useToast()
    const authStore = useAuthStore()

    /** Indique si la fenêtre de connexion est ouverte */
    const isConnecting = ref(false)

    /**
     * Lance le processus de connexion Spotify.
     * 
     * - Ouvre une popup vers le endpoint OAuth Spotify
     * - Surveille la fermeture de la popup (polling toutes les 1s)
     * - Vérifie l'état de connexion une fois la popup fermée
     * - Affiche une notification en cas d'échec
     * 
     * @param onConnected - Appelé une fois le compte relié
     * @throws Affiche un toast d'erreur si la popup est bloquée par le navigateur
     */
    async function spotifyConnection(onConnected: () => void) {
        if (isConnecting.value) return

        const popup = window.open('http://127.0.0.1:3333/spotify/link', 'spotify_oauth', 'width=600,height=800')

        if (!popup) {
            toast.add({ title: 'Fenêtre bloquée', description: "Autorise les fenêtres pop-up pour ce site, puis réessaie.", color: 'error' })
            return
        }

        isConnecting.value = true
        const interval = setInterval(async () => {
            if (popup.closed) {
                clearInterval(interval)
                await authStore.checkSpotifyConnection()

                isConnecting.value = false

                if (authStore.isSpotifyConnected) {
                    onConnected()
                } else {
                    toast.add({ title: "Échec", description: "La connexion à Spotify a échoué ou a été annulée.", color: 'error' })
                }
            }
        }, 1000)
    }

    return {
        isConnecting,
        spotifyConnection
    }
}