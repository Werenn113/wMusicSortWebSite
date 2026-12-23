import ConnectedAccount from '#models/connected_account'
import env from '#start/env'
import type { HttpContext } from '@adonisjs/core/http'
import type { Playlist, Track } from '#types/spotify'
import type {
  GoogleRefreshResponse,
  YoutubePage,
  YoutubePlaylist,
  YoutubePlaylistItem,
} from '#types/youtube'
import { renderOauthPopup } from '#utils/oauth_popup'
import { DateTime } from 'luxon'

/**
 * Erreur levée quand Google refuse le refresh token
 * L'utilisateur doit reconnecter son compte
 */
class ReconnectRequiredError extends Error {}

/**
 * Playlists des titres aimés, dans l'ordre où on les essaie
 * Google ne les renvoie pas avec les autres playlists :
 * - LM : titres aimés dans YouTube Music (id non documenté par Google, donc non garanti)
 * - LL : toutes les vidéos aimées sur YouTube, si LM n'est pas disponible
 */
const LIKED_PLAYLISTS = [
  { id: 'LM', name: 'Titres aimés' },
  { id: 'LL', name: 'Vidéos aimées' },
]

/**
 * Contrôleur pour gérer les interactions avec YouTube Music
 * Google n'a pas d'API propre à YouTube Music : ses playlists sont lues avec l'API YouTube
 * @class YoutubeController
 */
export default class YoutubeController {
  /**
   * URL de base de l'API YouTube
   * @private
   * @type {string}
   */
  private baseApiUrl = 'https://www.googleapis.com/youtube/v3'

  /**
   * Redirige l'utilisateur vers la page d'autorisation OAuth de Google
   * @param {HttpContext} context - Contexte HTTP contenant ally et response
   * @returns {Promise<void>} Redirection vers Google
   */
  async redirect({ ally, response }: HttpContext) {
    if (!env.get('GOOGLE_CLIENT_ID') || !env.get('GOOGLE_CLIENT_SECRET')) {
      return response.send(
        this.renderError(
          'not_configured',
          'YouTube Music n’est pas configuré : remplis GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET dans backend/.env.'
        )
      )
    }

    return ally.use('google').redirect()
  }

  /**
   * Gère le callback OAuth de Google après autorisation
   * Enregistre ou met à jour le compte YouTube connecté pour l'utilisateur
   * @param {HttpContext} context - Contexte HTTP contenant ally, auth, request et response
   * @returns {Promise<void>} Page HTML avec script de communication avec la fenêtre parente
   */
  async callback({ ally, auth, request, response }: HttpContext) {
    const google = ally.use('google')

    if (google.accessDenied()) {
      return response.send(this.renderError('access_denied', 'L’accès a été refusé.'))
    }
    if (google.hasError() || google.stateMisMatch()) {
      return response.send(this.renderError('oauth_error', 'Erreur de connexion. Réessaie.'))
    }

    // Google laisse l'utilisateur décocher une autorisation
    if (!String(request.input('scope', '')).includes('youtube.readonly')) {
      return response.send(
        this.renderError(
          'missing_scope',
          'Autorise l’accès à ton compte YouTube, puis réessaie.'
        )
      )
    }

    let googleUser
    try {
      googleUser = await google.user()
    } catch (error) {
      console.error('Erreur lors de la connexion à Google:', error)
      return response.send(this.renderError('google_error', 'Google a refusé la connexion.'))
    }

    const account = await ConnectedAccount.firstOrNew({
      userId: auth.user!.id,
      provider: 'youtube',
    })
    account.merge({
      providerUserId: googleUser.id,
      accessToken: googleUser.token.token,
      refreshToken: googleUser.token.refreshToken ?? account.refreshToken,
      expiresAt: DateTime.now().plus({ seconds: googleUser.token.expiresIn }),
    })
    await account.save()

    return response.send(
      renderOauthPopup('youtube-auth', {
        title: 'Connexion à YouTube Music réussie',
        message: 'Connexion réussie ! Cette fenêtre va se fermer...',
        result: { success: true },
        closeDelay: 500,
      })
    )
  }

  /**
   * Vérifie si l'utilisateur a un compte YouTube connecté
   * @param {HttpContext} context - Contexte HTTP contenant auth et response
   * @returns {Promise<void>} JSON avec statut de connexion { connected: boolean }
   */
  async status({ auth, response }: HttpContext) {
    const account = await this.findAccount(auth.user!.id)
    return response.json({ connected: account !== null })
  }

  /**
   * Déconnecte le compte YouTube de l'utilisateur
   * @param {HttpContext} context - Contexte HTTP contenant auth et response
   * @returns {Promise<void>} JSON avec message de confirmation ou erreur 404
   */
  async logout({ auth, response }: HttpContext) {
    const account = await this.findAccount(auth.user!.id)
    if (!account) {
      return response.notFound({ error: 'Aucun compte YouTube connecté' })
    }

    await account.delete()
    return response.ok({ message: 'Compte YouTube déconnecté avec succès' })
  }

  /**
   * Récupère toutes les playlists de l'utilisateur, en commençant par ses titres aimés
   * @param {HttpContext} context - Contexte HTTP contenant auth et response
   * @returns {Promise<void>} JSON avec tableau de playlists simplifiées
   */
  async getUserPlaylists({ auth, response }: HttpContext) {
    try {
      const playlists = await this.fetchAllPages<YoutubePlaylist>(auth.user!.id, 'playlists', {
        part: 'snippet,contentDetails',
        mine: 'true',
      })

      const simplifiedPlaylists: Playlist[] = playlists.map(({ id, snippet, contentDetails }) => {
        return {
          id,
          image: this.getImage(snippet.thumbnails),
          name: snippet.title,
          owner: { id: snippet.channelId, display_name: snippet.channelTitle },
          tracksCount: contentDetails.itemCount,
          url: `https://music.youtube.com/playlist?list=${encodeURIComponent(id)}`,
        }
      })

      const likedPlaylist = await this.getLikedPlaylist(auth.user!.id)
      if (likedPlaylist) simplifiedPlaylists.unshift(likedPlaylist)

      return response.json(simplifiedPlaylists)
    } catch (error) {
      return this.sendError(response, error, 'Impossible de récupérer les playlists')
    }
  }

  /**
   * Récupère tous les morceaux d'une playlist
   * @param {HttpContext} context - Contexte HTTP contenant auth, params et response
   * @param {string} context.params.playlistId - ID de la playlist YouTube
   * @returns {Promise<void>} JSON avec tableau de tracks simplifiées
   */
  async getPlaylistTracks({ auth, params, response }: HttpContext) {
    try {
      const items = await this.fetchAllPages<YoutubePlaylistItem>(auth.user!.id, 'playlistItems', {
        part: 'snippet',
        playlistId: params.playlistId,
      })

      // La Map évite d'afficher et de classer deux fois le même morceau
      const tracksById = new Map<string, Track>()
      for (const { snippet } of items) {
        // Vidéo supprimée ou privée
        if (!snippet.videoOwnerChannelTitle) continue

        const id = snippet.resourceId.videoId
        tracksById.set(id, {
          id,
          name: snippet.title,
          // Les chaînes générées par YouTube Music s'appellent "Nom de l'artiste - Topic"
          artists: [snippet.videoOwnerChannelTitle.replace(/ - Topic$/, '')],
        })
      }

      return response.json([...tracksById.values()])
    } catch (error) {
      return this.sendError(response, error, 'Impossible de récupérer les tracks de la playlist')
    }
  }

  /**
   * Récupère la playlist des titres aimés
   * @private
   * @param {number} userId - ID de l'utilisateur
   * @returns {Promise<Playlist | null>} Playlist simplifiée, ou null si aucun titre aimé n'est lisible
   */
  private async getLikedPlaylist(userId: number): Promise<Playlist | null> {
    const accessToken = await this.getValidToken(userId)

    for (const { id, name } of LIKED_PLAYLISTS) {
      try {
        // Un seul élément suffit pour connaître le nombre de titres et l'image
        const page = await this.fetchPage<YoutubePlaylistItem>(accessToken, 'playlistItems', {
          part: 'snippet',
          playlistId: id,
          maxResults: '1',
        })
        const firstItem = page.items?.[0]
        if (!firstItem) continue

        return {
          id,
          image: this.getImage(firstItem.snippet.thumbnails),
          name,
          owner: { id: 'me' },
          tracksCount: page.pageInfo?.totalResults ?? 0,
          url: `https://music.youtube.com/playlist?list=${id}`,
        }
      } catch (error) {
        // Les autres playlists doivent s'afficher même si celle-ci est refusée
        console.error(`Playlist ${id} indisponible:`, error)
      }
    }

    return null
  }

  /**
   * Choisit l'image à afficher parmi les miniatures de YouTube
   * @private
   */
  private getImage(thumbnails: Record<string, { url: string }> = {}): string[] {
    const image = thumbnails.medium ?? thumbnails.default
    return image ? [image.url] : []
  }

  /**
   * Récupère toutes les pages d'une liste de l'API YouTube
   * @private
   * @param {number} userId - ID de l'utilisateur
   * @param {string} resource - Ressource à lister (ex: 'playlists')
   * @param {Record<string, string>} params - Paramètres de la requête
   * @returns {Promise<T[]>} Éléments de toutes les pages
   * @throws {ReconnectRequiredError} Si le compte n'est pas ou plus connecté
   * @throws {Error} Si l'API YouTube renvoie une erreur
   */
  private async fetchAllPages<T>(
    userId: number,
    resource: string,
    params: Record<string, string>
  ): Promise<T[]> {
    const accessToken = await this.getValidToken(userId)
    const results: T[] = []
    let pageToken: string | undefined

    do {
      const page = await this.fetchPage<T>(accessToken, resource, {
        ...params,
        maxResults: '50',
        ...(pageToken && { pageToken }),
      })
      results.push(...(page.items ?? []))
      pageToken = page.nextPageToken
    } while (pageToken)

    return results
  }

  /**
   * Récupère une page d'une liste de l'API YouTube
   * @private
   * @param {string} accessToken - Token d'accès valide
   * @param {string} resource - Ressource à lister (ex: 'playlists')
   * @param {Record<string, string>} params - Paramètres de la requête
   * @returns {Promise<YoutubePage<T>>} Page de résultats
   * @throws {Error} Si l'API YouTube renvoie une erreur
   */
  private async fetchPage<T>(
    accessToken: string,
    resource: string,
    params: Record<string, string>
  ): Promise<YoutubePage<T>> {
    const query = new URLSearchParams(params)
    const apiResponse = await fetch(`${this.baseApiUrl}/${resource}?${query}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })

    if (!apiResponse.ok) {
      const errorBody = await apiResponse.text()
      // Un compte Google sans chaîne YouTube n'a aucune playlist
      if (apiResponse.status === 404 && errorBody.includes('channelNotFound')) return {}
      throw new Error(`YouTube API Error (${apiResponse.status}): ${errorBody}`)
    }

    return (await apiResponse.json()) as YoutubePage<T>
  }

  /**
   * Obtient un token d'accès valide pour l'API YouTube
   * Rafraîchit le token s'il expire dans moins de 60 secondes
   * @private
   * @param {number} userId - ID de l'utilisateur
   * @returns {Promise<string>} Token d'accès valide
   * @throws {ReconnectRequiredError} Si le compte n'est pas ou plus connecté
   */
  private async getValidToken(userId: number): Promise<string> {
    const account = await this.findAccount(userId)
    if (!account) throw new ReconnectRequiredError('Aucun compte YouTube connecté')

    const isValid = account.expiresAt && account.expiresAt > DateTime.now().plus({ seconds: 60 })
    if (isValid && account.accessToken) return account.accessToken

    const refreshResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: account.refreshToken!,
        client_id: env.get('GOOGLE_CLIENT_ID', ''),
        client_secret: env.get('GOOGLE_CLIENT_SECRET', ''),
      }),
    })

    if (!refreshResponse.ok) {
      const errorBody = await refreshResponse.text()
      // Accès révoqué, ou expiré (après 7 jours quand l'app Google est en mode test)
      if (errorBody.includes('invalid_grant')) {
        await account.delete()
        throw new ReconnectRequiredError('La connexion à YouTube a expiré')
      }
      throw new Error(`Refresh Token Error (${refreshResponse.status}): ${errorBody}`)
    }

    const data = (await refreshResponse.json()) as GoogleRefreshResponse
    account.accessToken = data.access_token
    account.expiresAt = DateTime.now().plus({ seconds: data.expires_in })
    await account.save()

    return data.access_token
  }

  /**
   * Récupère le compte YouTube connecté d'un utilisateur
   * @private
   * @param {number} userId - ID de l'utilisateur
   * @returns {Promise<ConnectedAccount | null>} Compte connecté, ou null
   */
  private findAccount(userId: number): Promise<ConnectedAccount | null> {
    return ConnectedAccount.query().where('user_id', userId).where('provider', 'youtube').first()
  }

  /**
   * Construit la page d'erreur affichée dans la popup de connexion
   * La popup reste ouverte pour que l'utilisateur puisse lire le message
   * @private
   */
  private renderError(error: string, message: string): string {
    return renderOauthPopup('youtube-auth', {
      title: 'Erreur de connexion à YouTube Music',
      message,
      result: { success: false, error },
    })
  }

  /**
   * Envoie une erreur 403 si le compte doit être reconnecté, sinon une erreur 502
   * @private
   */
  private sendError(response: HttpContext['response'], error: unknown, message: string) {
    if (error instanceof ReconnectRequiredError) {
      return response.forbidden({ error: error.message, code: 'reconnect_required' })
    }

    console.error(`${message}:`, error)
    return response.badGateway({ error: message })
  }
}
