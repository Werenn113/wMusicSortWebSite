import ConnectedAccount from "#models/connected_account";
import env from "#start/env";
import { HttpContext } from "@adonisjs/core/http";
import { Playlist, SpotifyPage, SpotifyPlaylist, SpotifyPlaylistItem, SpotifyRefreshResponse, Track } from "#types/spotify"
import { DateTime } from "luxon";
import User from "#models/user";
import { renderOauthPopup } from "#utils/oauth_popup"

/**
 * Contrôleur pour gérer les interactions avec l'API Spotify
 * Gère l'authentification OAuth, la récupération des playlists et des tracks
 * @class SpotifyController
 */
export default class SpotifyController {
    /**
     * URL de base de l'API Spotify
     * @private
     * @type {string}
     */
    private baseApiUrl: string

    /**
     * Initialise le contrôleur avec l'URL de base de l'API Spotify
     * @constructor
     */
    constructor() {
        this.baseApiUrl = "https://api.spotify.com/v1"
    }

    /**
     * Redirige l'utilisateur vers la page d'autorisation OAuth Spotify
     * @param {HttpContext} context - Contexte HTTP contenant ally
     * @returns {Promise<void>} Redirection vers Spotify
     */
    async redirect({ ally }: HttpContext) {
        return ally.use('spotify').redirect()
    }

    /**
     * Gère le callback OAuth de Spotify après autorisation
     * Enregistre ou met à jour le compte Spotify connecté pour l'utilisateur
     * @param {HttpContext} context - Contexte HTTP contenant ally, auth et response
     * @returns {Promise<void>} Page HTML avec script de communication avec la fenêtre parente
     */
    async callback({ ally, auth, response }: HttpContext) {
        const spotify = ally.use('spotify')

        if (spotify.accessDenied() || spotify.hasError() || spotify.stateMisMatch()) {
            // Le paramètre "error" vient de l'URL : on n'en garde que des codes connus
            let error = 'oauth_error'
            if (spotify.accessDenied()) error = 'access_denied'
            else if (spotify.stateMisMatch() && !spotify.hasError()) error = 'state_mismatch'

            return response.send(renderOauthPopup('spotify-auth', {
                title: 'Erreur de connexion à Spotify',
                message: 'Erreur de connexion. Cette fenêtre va se fermer...',
                result: { success: false, error },
                closeDelay: 0
            }))
        }

        let spotifyUser
        try {
            spotifyUser = await spotify.user()
        } catch (err: any) {
            // Ex. 403 sur /v1/me : compte Spotify non autorisé (app en mode développement)
            const status = Number(err?.response?.status) || 'unknown'
            return response.send(renderOauthPopup('spotify-auth', {
                title: 'Erreur de connexion à Spotify',
                message: `Spotify a refusé l'accès au profil (HTTP ${status}). Vérifie que ton compte Spotify est ajouté dans User Management de ton app sur le Spotify Developer Dashboard.`,
                result: { success: false, error: `spotify_api_${status}` }
            }))
        }
        const user = auth.user!

        await ConnectedAccount.updateOrCreate(
            {
                userId: user.id,
                provider: 'spotify'
            },
            {
                providerUserId: spotifyUser.id,
                accessToken: spotifyUser.token.token,
                refreshToken: spotifyUser.token.refreshToken,
                expiresAt: DateTime.now().plus({ seconds: spotifyUser.token.expiresIn })
            }
        )

        // Send success message and close window
        return response.send(renderOauthPopup('spotify-auth', {
            title: 'Connexion à Spotify réussie',
            message: 'Connexion réussie ! Cette fenêtre va se fermer...',
            result: { success: true },
            closeDelay: 500
        }))
    }

    /**
     * Vérifie si l'utilisateur a un compte Spotify connecté
     * @param {HttpContext} context - Contexte HTTP contenant auth et response
     * @returns {Promise<void>} JSON avec statut de connexion { connected: boolean }
     */
    public async status({ auth, response }: HttpContext) {
        const user = auth.user!

        try {
            await this.getSpotifyAccount(user.id)
            return response.json({ connected: true })
        } catch (error) {
            return response.json({ connected: false })
        }
    }

    /**
     * Déconnecte le compte Spotify de l'utilisateur
     * Supprime les données du compte connecté de la base de données
     * @param {HttpContext} context - Contexte HTTP contenant auth et response
     * @returns {Promise<void>} JSON avec message de confirmation ou erreur 404
     */
    public async logout({ auth, response }: HttpContext) {
        const user = auth.user!

        try {
            const spotifyAccount = await this.getSpotifyAccount(user.id)
            await spotifyAccount.delete()

            return response.status(200).json({
                message: "Compte Spotify déconnecté avec succès"
            })
        } catch (error) {
            return response.status(404).json({
                error: "Aucun compte Spotify connecté"
            })
        }
    }

    /**
     * Récupère la liste des playlists de l'utilisateur depuis Spotify
     * Parcourt toutes les pages de résultats (50 playlists par page)
     * @param {HttpContext} context - Contexte HTTP contenant auth et response
     * @returns {Promise<void>} JSON avec tableau de playlists simplifiées
     * @throws {Error} Si le compte Spotify n'est pas trouvé ou si l'API Spotify échoue
     */
    public async getUserPlaylists({ auth, response }: HttpContext) {
        const user: User = auth.user!

        const spotifyAccount = await this.getSpotifyAccount(user.id)
        const accessToken = await this.getValidToken(spotifyAccount)

        try {
            const playlists = await this.fetchAllPages<SpotifyPlaylist | null>('/me/playlists', 50, accessToken)

            const simplifiedPlaylists: Playlist[] = playlists
                .filter((playlist) => playlist !== null)
                .map((playlist) => ({
                    id: playlist.id,
                    image: (playlist.images ?? []).map(img => img.url),
                    name: playlist.name,
                    owner: playlist.owner,
                    // Spotify ne donne pas le contenu des playlists des autres utilisateurs
                    tracksCount: playlist.items?.total ?? playlist.tracks?.total ?? null,
                    url: playlist.uri
                }))

            return response.json(simplifiedPlaylists)

        } catch (error) {
            console.error('Erreur lors de la récupération des playlists:', error)
            return response.status(500).json({
                error: 'Impossible de récupérer les playlists',
                detail: error instanceof Error ? error.message : 'Erreur inconnue'
            })
        }
    }

    /**
     * Récupère toutes les tracks d'une playlist Spotify spécifique
     * @param {HttpContext} context - Contexte HTTP contenant auth, params et response
     * @param {string} context.params.playlistId - ID de la playlist Spotify
     * @returns {Promise<void>} JSON avec tableau de tracks simplifiées
     * @throws {Error} Si le compte Spotify n'est pas trouvé ou si l'API Spotify échoue
     */
    public async getPlaylistTracks({ auth, params, response }: HttpContext) {
        const user: User = auth.user!

        const spotifyAccount = await this.getSpotifyAccount(user.id)
        const accessToken = await this.getValidToken(spotifyAccount)

        try {
            const playlistId = encodeURIComponent(params.playlistId)
            const items = await this.fetchAllPages<SpotifyPlaylistItem>(`/playlists/${playlistId}/items`, 100, accessToken)

            // On ignore ce qui ne peut pas être classé : morceaux supprimés (null),
            // fichiers locaux (sans id) et épisodes de podcast.
            // La Map évite d'afficher et de classer deux fois le même morceau.
            const tracksById = new Map<string, Track>()
            for (const entry of items) {
                const track = entry?.item ?? entry?.track
                if (!track?.id || entry.is_local || track.type !== 'track') continue

                tracksById.set(track.id, {
                    id: track.id,
                    name: track.name,
                    artists: track.artists.map(artist => artist.name)
                })
            }
            const simplifiedTracks = [...tracksById.values()]

            return response.json(simplifiedTracks)
        } catch (error) {
            console.error('Erreur lors de la récupération des tracks:', error)
            return response.status(500).json({
                error: 'Impossible de récupérer les tracks de la playlist',
                detail: error instanceof Error ? error.message : 'Erreur inconnue'
            })
        }
    }

    /**
     * Récupère toutes les pages d'une liste de l'API Spotify
     * @private
     * @param {string} path - Chemin de l'endpoint (ex: '/me/playlists')
     * @param {number} limit - Nombre d'éléments par page (maximum accepté par l'endpoint)
     * @param {string} accessToken - Token d'accès Spotify valide
     * @returns {Promise<T[]>} Éléments de toutes les pages
     * @throws {Error} Si l'API Spotify renvoie une erreur
     */
    private async fetchAllPages<T>(path: string, limit: number, accessToken: string): Promise<T[]> {
        const results: T[] = []
        let hasNext = true

        for (let offset = 0; hasNext; offset += limit) {
            const apiResponse = await fetch(`${this.baseApiUrl}${path}?limit=${limit}&offset=${offset}`, {
                headers: { 'Authorization': `Bearer ${accessToken}` }
            })

            if (!apiResponse.ok) {
                const errorBody = await apiResponse.text()
                throw new Error(`Spotify API Error (${apiResponse.status}): ${errorBody}`)
            }

            const page = await apiResponse.json() as SpotifyPage<T>
            results.push(...page.items)
            hasNext = Boolean(page.next)
        }

        return results
    }

    /**
     * Récupère le compte Spotify connecté pour un utilisateur
     * @private
     * @param {number} userId - ID de l'utilisateur
     * @returns {Promise<ConnectedAccount>} Compte Spotify connecté
     * @throws {ModelNotFoundException} Si aucun compte Spotify n'est trouvé
     */
    private async getSpotifyAccount(userId: number): Promise<ConnectedAccount> {
        return await ConnectedAccount.query()
            .where('user_id', userId)
            .where('provider', 'spotify')
            .firstOrFail()
    }

    /**
     * Obtient un token d'accès valide pour l'API Spotify
     * Rafraîchit automatiquement le token s'il est expiré ou expire dans moins de 60 secondes
     * @private
     * @param {ConnectedAccount} account - Compte connecté Spotify de l'utilisateur
     * @returns {Promise<string>} Token d'accès valide
     * @throws {Error} Si le rafraîchissement du token échoue
     */
    private async getValidToken(account: ConnectedAccount): Promise<string> {
        const isExpired = !account.expiresAt || account.expiresAt <= DateTime.now().plus({ seconds: 60 })
        if (!isExpired && account.accessToken) {
            return account.accessToken
        }

        console.log("Token expired, refreshing...")

        try {
            const basicAuth = Buffer.from(
                `${env.get('SPOTIFY_CLIENT_ID')}:${env.get('SPOTIFY_CLIENT_SECRET')}`
            ).toString('base64')

            const bodyParams = new URLSearchParams()
            bodyParams.append('grant_type', 'refresh_token')
            bodyParams.append('refresh_token', account.refreshToken!)

            const refreshResponse = await fetch('https://accounts.spotify.com/api/token', {
                method: 'POST',
                headers: {
                    'Authorization': `Basic ${basicAuth}`,
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: bodyParams
            })

            if (!refreshResponse.ok) {
                const errorBody = await refreshResponse.text()
                throw new Error(`Refresh Token Error (${refreshResponse.status}): ${errorBody}`)
            }

            const data = await refreshResponse.json() as SpotifyRefreshResponse

            account.accessToken = data.access_token
            if (data.refresh_token) {
                account.refreshToken = data.refresh_token
            }
            account.expiresAt = DateTime.now().plus({ seconds: data.expires_in })

            await account.save()

            return account.accessToken
        } catch (error) {
            console.error("Unable to refresh token", error instanceof Error ? error.message : String(error))
            throw new Error("Token refresh error")
        }
    }
}