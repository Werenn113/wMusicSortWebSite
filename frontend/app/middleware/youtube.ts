/**
 * Middleware de protection des routes nécessitant une connexion YouTube Music.
 *
 * Redirige vers la page de connexion si l'utilisateur n'est pas authentifié,
 * et vers le dashboard s'il n'a pas connecté YouTube Music.
 */
export default defineNuxtRouteMiddleware(async (to) => {
    const authStore = useAuthStore()

    if (!authStore.isAuthenticated) {
        return navigateTo({ path: '/auth/login', query: { redirect: to.fullPath } })
    }

    // L'état YouTube n'est pas encore connu après un rechargement de la page
    if (!authStore.isYoutubeConnected) {
        await authStore.checkYoutubeConnection()
    }

    if (!authStore.isYoutubeConnected) {
        return navigateTo('/dashboard')
    }
})
