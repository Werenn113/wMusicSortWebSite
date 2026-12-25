/** Clé du navigateur où est gardée la création en cours */
const STORAGE_KEY = 'wmusicsort-creation'

/** Nombre de titres envoyés par requête : YouTube les ajoute un par un, à peu près un par seconde */
const BATCH_SIZE = 5

/** Raison d'une création incomplète */
export type CreationError =
    | 'quota'
    | 'permission'
    | 'reconnect'
    | 'channel'
    | 'session'
    | 'stopped'
    | 'failed'

/** Codes d'erreur du backend, traduits en raison à afficher */
const ERRORS_BY_CODE: Record<string, CreationError> = {
    quota_reached: 'quota',
    permission_required: 'permission',
    reconnect_required: 'reconnect',
    channel_required: 'channel',
}

/**
 * Composable gérant la création des playlists triées dans YouTube Music.
 *
 * YouTube limite le nombre d'ajouts par jour : une grande playlist peut demander
 * plusieurs jours. L'avancement est donc gardé dans le navigateur après chaque lot,
 * avec les titres prévus, pour reprendre plus tard sans refaire le tri.
 *
 * @returns Création en cours et fonctions pour la lancer, l'arrêter et l'oublier
 */
export const usePlaylistCreation = () => {
    const authStore = useAuthStore()

    /** Playlists à créer ou déjà créées, null si aucune création n'a été lancée */
    const creation = useState<PlaylistCreation | null>('playlistCreation', () => null)

    /** Indique si des titres sont en train d'être rangés */
    const isCreating = ref(false)

    /** Raison de l'arrêt de la création, null si elle a abouti */
    const error = ref<CreationError | null>(null)

    /** Ajouts encore possibles aujourd'hui, null si le nombre n'est pas connu */
    const quota = ref<YoutubeQuota | null>(null)

    const totalCount = computed(() =>
        creation.value?.playlists.reduce((sum, { tracks }) => sum + tracks.length, 0) ?? 0
    )
    const remainingCount = computed(() =>
        creation.value?.playlists.reduce((sum, playlist) => sum + getRemainingTracks(playlist).length, 0) ?? 0
    )

    let controller: AbortController | null = null

    /** Titres d'une playlist que YouTube n'a pas encore acceptés ni refusés */
    const getRemainingTracks = ({ tracks, addedIds, refusedIds }: SortedPlaylist) => {
        const handled = new Set([...addedIds, ...refusedIds])
        return tracks.filter(({ id }) => !handled.has(id))
    }

    /**
     * Garde la création dans le navigateur tant qu'elle n'est pas terminée.
     * L'id de l'utilisateur évite de la montrer à quelqu'un d'autre.
     */
    const save = () => {
        try {
            if (!creation.value || remainingCount.value === 0) {
                localStorage.removeItem(STORAGE_KEY)
                return
            }
            localStorage.setItem(STORAGE_KEY, JSON.stringify({
                userId: authStore.user?.id,
                creation: creation.value
            }))
        } catch {
            // Stockage plein ou bloqué : la création reste en mémoire
        }
    }

    /**
     * Reprend la création inachevée de la dernière visite.
     * À appeler dans le navigateur seulement (onMounted).
     */
    const restoreCreation = () => {
        if (creation.value) return
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
            if (saved && saved.userId === authStore.user?.id) creation.value = saved.creation
        } catch {
            // Contenu illisible : rien à reprendre
        }
    }

    /** Oublie la création. Les playlists déjà créées restent dans YouTube Music. */
    const clearCreation = () => {
        stopCreation()
        creation.value = null
        error.value = null
        save()
    }

    /** Demande combien d'ajouts sont encore possibles aujourd'hui */
    const refreshQuota = async () => {
        try {
            quota.value = await $fetch<YoutubeQuota>('/api/youtube/quota', { credentials: 'include' })
        } catch {
            quota.value = null
        }
    }

    /** Arrête la création en cours. Les titres déjà rangés le restent. */
    const stopCreation = () => {
        if (!controller) return

        controller.abort()
        controller = null
        isCreating.value = false
        error.value = 'stopped'
    }

    /**
     * Prépare une nouvelle création, puis la lance.
     *
     * @param playlistName - Nom de la playlist triée
     * @param playlists - Nom et titres de chaque playlist à créer
     */
    const startCreation = (playlistName: string, playlists: Pick<SortedPlaylist, 'name' | 'tracks'>[]) => {
        creation.value = {
            playlistName,
            playlists: playlists.map(({ name, tracks }) => ({
                name,
                tracks: tracks.map(({ id, name: title }) => ({ id, name: title })),
                addedIds: [],
                refusedIds: []
            }))
        }
        save()
        return resumeCreation()
    }

    /** Lance la création, ou la reprend là où elle s'est arrêtée */
    const resumeCreation = async () => {
        if (!creation.value || isCreating.value) return

        const current = new AbortController()
        controller = current
        isCreating.value = true
        error.value = null

        try {
            for (const playlist of creation.value.playlists) {
                await fillPlaylist(playlist, current)
                if (controller !== current) return
            }
        } catch (reason) {
            if (controller !== current) return

            const { status, data } = reason as { status?: number, data?: { code?: string } }
            error.value = ERRORS_BY_CODE[data?.code ?? ''] ?? (status === 401 ? 'session' : 'failed')
        } finally {
            if (controller === current) {
                controller = null
                isCreating.value = false
                refreshQuota()
            }
        }
    }

    /**
     * Crée une playlist si besoin, et y range les titres qui manquent.
     *
     * @param playlist - Playlist à remplir
     * @param current - Contrôleur de cette création, pour savoir si elle a été arrêtée
     */
    const fillPlaylist = async (playlist: SortedPlaylist, current: AbortController) => {
        const options = { credentials: 'include', signal: current.signal, retry: 0 } as const
        if (getRemainingTracks(playlist).length === 0) return

        if (playlist.id) {
            // Un lot a pu être rangé sans que la réponse arrive : on ne l'ajoute pas deux fois
            try {
                const tracks = await $fetch<Track[]>(`/api/youtube/tracks/${encodeURIComponent(playlist.id)}`, options)
                const presentIds = new Set(tracks.map(({ id }) => id))
                getRemainingTracks(playlist).forEach(({ id }) => {
                    if (presentIds.has(id)) playlist.addedIds.push(id)
                })
            } catch (reason) {
                if ((reason as { data?: { code?: string } }).data?.code !== 'playlist_missing') throw reason

                // Supprimée dans YouTube Music depuis la dernière fois : on la recrée
                playlist.id = undefined
                playlist.url = undefined
                playlist.addedIds = []
            }
            if (controller !== current) return
        }

        if (!playlist.id) {
            const { id, url } = await $fetch<{ id: string, url: string }>('/api/youtube/playlists', {
                ...options,
                method: 'POST',
                body: { name: playlist.name }
            })
            playlist.id = id
            playlist.url = url
            save()
            if (controller !== current) return
        }

        while (getRemainingTracks(playlist).length > 0) {
            const trackIds = getRemainingTracks(playlist).slice(0, BATCH_SIZE).map(({ id }) => id)
            const { added, refused } = await $fetch<{ added: string[], refused: string[] }>(
                `/api/youtube/playlists/${encodeURIComponent(playlist.id)}/tracks`,
                { ...options, method: 'POST', body: { trackIds } }
            )
            playlist.addedIds.push(...added)
            playlist.refusedIds.push(...refused)
            save()
            if (controller !== current) return
        }
    }

    onScopeDispose(stopCreation)

    return {
        creation,
        isCreating,
        error,
        quota,
        totalCount,
        remainingCount,
        restoreCreation,
        clearCreation,
        refreshQuota,
        startCreation,
        resumeCreation,
        stopCreation
    }
}
