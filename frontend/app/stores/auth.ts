import { defineStore } from "pinia";
import { ref } from 'vue';

/**
 * Store Pinia gérant l'authentification des utilisateurs et la connexion aux plateformes musicales.
 * 
 * @example
 * ```typescript
 * const authStore = useAuthStore()
 * 
 * // Connexion
 * await authStore.login({ email: 'user@example.com', password: 'password' })
 * 
 * // Vérifier l'authentification
 * if (authStore.isAuthenticated) {
 *   console.log('Utilisateur connecté:', authStore.user?.username)
 * }
 * ```
 */
export const useAuthStore = defineStore("users", () => {
    /** Côté serveur, transmet au backend le cookie de session du navigateur */
    const requestFetch = useRequestFetch()

    /** Données de l'utilisateur connecté (null si non authentifié) */
    const user = ref<User | null>(null);

    /** Computed vérifiant si un utilisateur est connecté */
    const isAuthenticated = computed(() => !!user.value)

    /** État de la connexion au compte Spotify */
    const isSpotifyConnected = ref(false)

    /** État de la connexion au compte YouTube Music */
    const isYoutubeConnected = ref(false)

    /**
     * Enregistre un nouvel utilisateur dans l'application.
     * 
     * @param registerDatas - Données d'enregistrement (email, username, password)
     * @throws {Error} Si l'enregistrement échoue (email déjà utilisé, etc.)
     * 
     * @example
     * ```typescript
     * await authStore.register({
     *   email: 'user@example.com',
     *   username: 'johndoe',
     *   password: 'securePassword123'
     * })
     * ```
     */
    async function register(registerDatas: RegisterSchema) {
        try {
            await $fetch('/api/auth/register', {
                method: 'POST',
                body: registerDatas,
                credentials: 'include'
            })
            await fetchUserDatas()
        } catch (error) {
            throw error
        }
    }

    /**
     * Connecte un utilisateur existant.
     * 
     * @param loginDatas - Identifiants de connexion (email, password)
     * @throws {Error} Si les identifiants sont incorrects
     * 
     * @example
     * ```typescript
     * await authStore.login({
     *   email: 'user@example.com',
     *   password: 'password123'
     * })
     * ```
     */
    async function login(loginDatas: LoginSchema) {
        try {
            await $fetch('/api/auth/login', {
                method: 'POST',
                body: loginDatas,
                credentials: 'include'
            })
            await fetchUserDatas()
        } catch (error) {
            console.error("Erreur d'authentification", error) // TODO: retirer ça
            throw error;
        }
    }

    /**
     * Récupère les données de l'utilisateur connecté depuis le backend.
     * 
     * Cette méthode est appelée automatiquement après login/register et au démarrage
     * de l'application pour restaurer la session.
     * 
     * @example
     * ```typescript
     * await authStore.fetchUserDatas()
     * if (authStore.user) {
     *   console.log('Session restaurée')
     * }
     * ```
     */
    async function fetchUserDatas() {
        try {
            const data = await requestFetch<User>('/api/auth/user_data', { credentials: 'include' })
            user.value = data
        } catch (error) {
            user.value = null
        }
    }

    /**
     * Déconnecte l'utilisateur actuel.
     * 
     * Supprime la session côté serveur et réinitialise l'état local.
     * 
     * @example
     * ```typescript
     * await authStore.logout()
     * // L'utilisateur est redirigé vers la page d'accueil
     * ```
     */
    async function logout() {
        await $fetch('/api/auth/logout', {
            method: 'POST',
            credentials: 'include'
        })
        clearUser()
    }

    /**
     * Déconnecte l'utilisateur de tous ses appareils, y compris celui-ci.
     */
    async function logoutAll() {
        await $fetch('/api/auth/logout_all', {
            method: 'POST',
            credentials: 'include'
        })
        clearUser()
    }

    /**
     * Modifie le nom d'utilisateur et l'email.
     * 
     * @param profileDatas - Nouvelles données (le mot de passe actuel est requis si l'email change)
     * @throws {Error} Si les données sont refusées par le backend
     */
    async function updateProfile(profileDatas: ProfileSchema) {
        user.value = await $fetch<User>('/api/auth/user_data', {
            method: 'PUT',
            body: profileDatas,
            credentials: 'include'
        })
    }

    /**
     * Change le mot de passe et déconnecte les autres appareils.
     * 
     * @param passwordDatas - Mot de passe actuel et nouveau mot de passe
     * @throws {Error} Si le mot de passe actuel est incorrect
     */
    async function updatePassword(passwordDatas: PasswordSchema) {
        await $fetch('/api/auth/password', {
            method: 'PUT',
            body: passwordDatas,
            credentials: 'include'
        })
    }

    /**
     * Supprime définitivement le compte de l'utilisateur.
     * 
     * @param accountDatas - Mot de passe actuel, pour confirmer
     * @throws {Error} Si le mot de passe est incorrect
     */
    async function deleteAccount(accountDatas: DeleteAccountSchema) {
        await $fetch('/api/auth/delete_user', {
            method: 'DELETE',
            body: accountDatas,
            credentials: 'include'
        })
        clearUser()
    }

    /** Oublie l'utilisateur et l'état de ses comptes musicaux */
    function clearUser() {
        user.value = null
        isSpotifyConnected.value = false
        isYoutubeConnected.value = false
    }

    /**
     * Vérifie si l'utilisateur a connecté son compte Spotify.
     * 
     * Cette méthode doit être appelée après le retour du flux OAuth Spotify
     * ou au chargement du dashboard.
     * 
     * @example
     * ```typescript
     * await authStore.checkSpotifyConnection()
     * if (authStore.isSpotifyConnected) {
     *   console.log('Spotify connecté')
     * }
     * ```
     */
    async function checkSpotifyConnection() {
        try {
            const response = await requestFetch<{ connected: boolean }>('/api/spotify/status', { credentials: 'include' })
            isSpotifyConnected.value = response.connected
        } catch (error) {
            isSpotifyConnected.value = false
        }
    }

    /**
     * Vérifie si l'utilisateur a connecté son compte YouTube Music.
     */
    async function checkYoutubeConnection() {
        try {
            const response = await requestFetch<{ connected: boolean }>('/api/youtube/status', { credentials: 'include' })
            isYoutubeConnected.value = response.connected
        } catch {
            isYoutubeConnected.value = false
        }
    }

    return { user, isAuthenticated, isSpotifyConnected, isYoutubeConnected, register, login, fetchUserDatas, logout, logoutAll, updateProfile, updatePassword, deleteAccount, checkSpotifyConnection, checkYoutubeConnection };
});