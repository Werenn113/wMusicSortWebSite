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
        email: 'Adresse e-mail invalide',
        inviteCode: 'Code d\'invitation incorrect'
    }

    /** Message affiché quand l'e-mail appartient à un autre compte */
    const EMAIL_TAKEN = 'Un compte utilise déjà cette adresse e-mail'

    /**
     * Affiche l'erreur sous le champ concerné, ou dans un toast si elle n'en vise aucun.
     * 
     * @param error - Erreur levée par $fetch
     */
    function showError(error: unknown) {
        if ((error as { status?: number }).status === 429) {
            toast.add(TOO_MANY_ATTEMPTS)
            return
        }

        const errors = ((error as { data?: ValidationErrors }).data?.errors ?? [])
            .filter(({ field }) => field in messages)
            .map(({ field, rule }) => ({
                name: field,
                message: rule === 'database.unique' ? EMAIL_TAKEN : messages[field]!
            }))

        if (errors.length === 0) {
            toast.add({ title: 'Erreur', description: 'Rien n\'a été enregistré. Réessaie dans un instant.', color: 'error' })
            return
        }

        form.value?.setErrors(errors)
    }

    return { form, showError }
}
