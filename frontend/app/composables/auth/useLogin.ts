import type { FormSubmitEvent } from "@nuxt/ui" // TODO : voir si on peut enlever ça

/**
 * Composable gérant la logique de connexion utilisateur.
 * 
 * Fournit la validation de formulaire, l'envoi des données et la gestion des erreurs
 * pour le processus de connexion.
 * 
 * @returns Objet contenant les données du formulaire et le handler de soumission
 * 
 * @example
 * ```vue
 * <script setup>
 * const { loginDatas, onSubmit } = useLogin()
 * </script>
 * 
 * <template>
 *   <UForm :state="loginDatas" @submit="onSubmit" />
 * </template>
 * ```
 */
export const useLogin = () => {
    const authStore = useAuthStore()
    const toast = useToast()
    const route = useRoute()

    /** Indique que l'e-mail ou le mot de passe est incorrect */
    const hasWrongCredentials = ref(false)

    /**
     * Objet réactif contenant les données du formulaire de connexion.
     * Initialisé avec des valeurs undefined pour la validation.
     */
    const loginDatas = reactive<Partial<LoginSchema>>({
        email: undefined,
        password: undefined
    })

    /**
     * Gestionnaire de soumission du formulaire de connexion.
     * 
     * Tente de connecter l'utilisateur via le store d'authentification,
     * puis redirige vers la page demandée avant la connexion, ou vers les playlists.
     * Sans compte musical relié, cette dernière renvoie au tableau de bord.
     * 
     * @param event - Événement de soumission contenant les données validées par le schéma Zod
     */
    async function onSubmit(event: FormSubmitEvent<LoginSchema>) {
        hasWrongCredentials.value = false

        try {
            await authStore.login(event.data)
        } catch (error) {
            const status = (error as { status?: number }).status
            if (status === 400) {
                hasWrongCredentials.value = true
                return
            }
            if (status === 429) {
                toast.add(TOO_MANY_ATTEMPTS)
                return
            }
            toast.add({
                title: "Connexion impossible",
                description: "Le site ne répond pas. Réessaie dans un instant.",
                color: 'error'
            })
            return
        }

        // Seule une page du site est acceptée comme destination
        const redirect = route.query.redirect?.toString() ?? ''
        await navigateTo(/^\/(?![/\\])/.test(redirect) ? redirect : '/youtube/analyse')
    }

    return {
        loginDatas,
        hasWrongCredentials,
        onSubmit
    }
}
