import type { Form } from '@nuxt/ui'

/** Réponse du backend quand il refuse des données (statut 422) */
type ValidationErrors = {
    errors?: { field: string, rule?: string }[]
}

/**
 * Composable affichant dans un formulaire les erreurs renvoyées par le backend.
 * 
 * @returns Référence à poser sur le UForm et fonction qui affiche une erreur
 */
export const useFormErrors = <T extends object>() => {
    const toast = useToast()
    const form = useTemplateRef<Form<T>>('form')

    /** Messages des erreurs que seul le backend peut détecter */
    const messages: Record<string, string> = {
        currentPassword: 'Mot de passe incorrect',
        email: 'Cette adresse e-mail est déjà utilisée ou invalide'
    }

    /**
     * Affiche l'erreur sous le champ concerné, ou dans un toast si elle n'en vise aucun.
     * 
     * @param error - Erreur levée par $fetch
     */
    function showError(error: unknown) {
        const fields = ((error as { data?: ValidationErrors }).data?.errors ?? [])
            .map(({ field }) => field)
            .filter((field) => field in messages)

        if (fields.length === 0) {
            toast.add({ title: 'Erreur', description: 'La modification a échoué. Réessaie dans un instant.', color: 'error' })
            return
        }

        form.value?.setErrors(fields.map((name) => ({ name, message: messages[name]! })))
    }

    return { form, showError }
}
