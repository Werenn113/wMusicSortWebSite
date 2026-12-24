/** Message affiché quand le backend bloque des essais trop nombreux (statut 429) */
export const TOO_MANY_ATTEMPTS = {
    title: 'Trop d\'essais',
    description: 'Attends 15 minutes, puis réessaie.',
    color: 'error'
} as const
