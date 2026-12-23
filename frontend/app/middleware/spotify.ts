/**
 * Middleware de protection des routes nécessitant une connexion Spotify.
 * 
 * Vérifie que l'utilisateur est authentifié ET a connecté son compte Spotify.
 * Redirige vers la page de connexion s'il n'est pas authentifié,
 * et vers le dashboard s'il n'a pas connecté Spotify.
 * 
 * Utilisé pour protéger les pages d'analyse de playlists Spotify.
 * 
 * @example
 * ```vue
 * <script setup>
 * definePageMeta({
 *   middleware: 'spotify'
 * })
 * </script>
 * ```
 */
export default defineNuxtRouteMiddleware(async () => {
    const authStore = useAuthStore()

    if (!authStore.isAuthenticated) {
        return navigateTo('/auth/login')
    }

    // L'état Spotify n'est pas encore connu après un rechargement de la page
    if (!authStore.isSpotifyConnected) {
        await authStore.checkSpotifyConnection()
    }

    if (!authStore.isSpotifyConnected) {
        return navigateTo('/dashboard')
    }
})