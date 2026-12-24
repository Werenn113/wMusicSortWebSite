import ConnectedAccount from '#models/connected_account'
import env from '#start/env'
import type { HttpContext } from '@adonisjs/core/http'
import type { Playlist, Track } from '#types/spotify'
import type { YoutubePlaylist, YoutubePlaylistItem } from '#types/youtube'
import youtubeApi, { YoutubeError } from '#services/youtube_api_service'
import type { YoutubeErrorCode } from '#services/youtube_api_service'
import { renderOauthPopup } from '#utils/oauth_popup'
import vine from '@vinejs/vine'
import { DateTime } from 'luxon'

/**
 * Autorisations Google : lire suffit pour trier, l'écriture n'est demandée
 * qu'à la première création de playlists
 */
const READ_SCOPE = 'https://www.googleapis.com/auth/youtube.readonly'
const WRITE_SCOPE = 'https://www.googleapis.com/auth/youtube'

/**
 * Statut HTTP envoyé pour chaque refus de YouTube
 */
const STATUS_BY_CODE: Record<YoutubeErrorCode, number> = {
  reconnect_required: 403,
  permission_required: 403,
  channel_required: 403,
  quota_reached: 429,
  playlist_missing: 404,
}

/**
 * Valide le nom d'une playlist à créer
 * YouTube refuse les chevrons et les noms de plus de 150 caractères
 */
const createPlaylistValidator = vine.compile(
  vine.object({
    name: vine
      .string()
      .trim()
      .minLength(1)
      .maxLength(150)
      .regex(/^[^<>]*$/),
  })
)

/**
 * Valide les titres à ranger dans une playlist
 * Les lots sont petits, car YouTube n'accepte qu'un titre à la fois
 */
const addTracksValidator = vine.compile(
  vine.object({
    trackIds: vine
      .array(vine.string().regex(/^[\w-]+$/))
      .minLength(1)
      .maxLength(10)
      .distinct(),
  })
)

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
   * Redirige l'utilisateur vers la page d'autorisation OAuth de Google
   * Avec "?acces=creation", demande aussi le droit de créer des playlists
   * @param {HttpContext} context - Contexte HTTP contenant ally, auth, request et response
   * @returns {Promise<void>} Redirection vers Google
   */
  async redirect({ ally, auth, request, response }: HttpContext) {
    if (!env.get('GOOGLE_CLIENT_ID') || !env.get('GOOGLE_CLIENT_SECRET')) {
      return response.send(
        this.renderError(
          'not_configured',
          'YouTube Music n’est pas configuré : remplis GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET dans backend/.env.'
        )
      )
    }

    const canCreate = request.input('acces') === 'creation'
    const account = canCreate ? await youtubeApi.findAccount(auth.user!.id) : null

    return ally.use('google').redirect((googleRequest) => {
      // Garde le droit de créer des playlists quand le compte est relié à nouveau
      googleRequest.param('include_granted_scopes', 'true')
      if (canCreate) googleRequest.clearScopes().scopes(['openid', 'userinfo.email', WRITE_SCOPE])
      // Propose le compte Google déjà relié
      if (account) googleRequest.param('login_hint', account.providerUserId)
    })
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
    const scopes = String(request.input('scope', '')).split(' ')
    if (!scopes.includes(READ_SCOPE) && !scopes.includes(WRITE_SCOPE)) {
      return response.send(
        this.renderError('missing_scope', 'Autorise l’accès à ton compte YouTube, puis réessaie.')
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
    const account = await youtubeApi.findAccount(auth.user!.id)
    return response.json({ connected: account !== null })
  }

  /**
   * Déconnecte le compte YouTube de l'utilisateur
   * @param {HttpContext} context - Contexte HTTP contenant auth et response
   * @returns {Promise<void>} JSON avec message de confirmation ou erreur 404
   */
  async logout({ auth, response }: HttpContext) {
    const account = await youtubeApi.findAccount(auth.user!.id)
    if (!account) {
      return response.notFound({ error: 'Aucun compte YouTube connecté' })
    }

    await youtubeApi.disconnect(account)
    return response.ok({ message: 'Compte YouTube déconnecté avec succès' })
  }

  /**
   * Récupère toutes les playlists de l'utilisateur, en commençant par ses titres aimés
   * @param {HttpContext} context - Contexte HTTP contenant auth et response
   * @returns {Promise<void>} JSON avec tableau de playlists simplifiées
   */
  async getUserPlaylists({ auth, response }: HttpContext) {
    try {
      const playlists = await youtubeApi.fetchAllPages<YoutubePlaylist>(
        auth.user!.id,
        'playlists',
        {
          part: 'snippet,contentDetails',
          mine: 'true',
        }
      )

      const simplifiedPlaylists: Playlist[] = playlists.map(({ id, snippet, contentDetails }) => {
        return {
          id,
          image: this.getImage(snippet.thumbnails),
          name: snippet.title,
          owner: { id: snippet.channelId, display_name: snippet.channelTitle },
          tracksCount: contentDetails.itemCount,
          url: this.getPlaylistUrl(id),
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
      const items = await youtubeApi.fetchAllPages<YoutubePlaylistItem>(
        auth.user!.id,
        'playlistItems',
        {
          part: 'snippet',
          playlistId: params.playlistId,
        }
      )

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
   * Donne le nombre d'ajouts encore possibles aujourd'hui (playlists et titres)
   * @param {HttpContext} context - Contexte HTTP contenant response
   * @returns {Promise<void>} JSON { remaining: number, resetAt: string }
   */
  async getQuota({ response }: HttpContext) {
    return response.json(await youtubeApi.getQuota())
  }

  /**
   * Crée une playlist privée et vide
   * @param {HttpContext} context - Contexte HTTP contenant auth, request et response
   * @returns {Promise<void>} JSON { id: string, url: string }
   */
  async createPlaylist({ auth, request, response }: HttpContext) {
    const { name } = await request.validateUsing(createPlaylistValidator)

    try {
      const { id } = await youtubeApi.insert<{ id: string }>(auth.user!.id, 'playlists', {
        snippet: { title: name, description: 'Créée avec wMusicSort' },
        status: { privacyStatus: 'private' },
      })

      return response.created({ id, url: this.getPlaylistUrl(id) })
    } catch (error) {
      return this.sendError(response, error, 'Impossible de créer la playlist')
    }
  }

  /**
   * Range des morceaux dans une playlist, l'un après l'autre pour garder leur ordre
   * @param {HttpContext} context - Contexte HTTP contenant auth, params, request et response
   * @param {string} context.params.playlistId - ID de la playlist YouTube
   * @returns {Promise<void>} JSON { added, refused } avec les ids des morceaux traités.
   * Ceux qui manquent n'ont pas été essayés : les renvoyer donne la raison de l'arrêt
   */
  async addTracks({ auth, params, request, response }: HttpContext) {
    const { trackIds } = await request.validateUsing(addTracksValidator)
    const added: string[] = []
    const refused: string[] = []

    for (const videoId of trackIds) {
      try {
        await youtubeApi.insert(auth.user!.id, 'playlistItems', {
          snippet: {
            playlistId: params.playlistId,
            resourceId: { kind: 'youtube#video', videoId },
          },
        })
        added.push(videoId)
      } catch (error) {
        // Seul ce morceau est en cause : vidéo supprimée, privée ou bloquée
        if (this.isTrackRefusal(error)) {
          console.error(`Morceau ${videoId} refusé:`, error)
          refused.push(videoId)
          continue
        }
        // Rien n'a encore été fait : l'erreur est la réponse
        if (added.length + refused.length === 0) {
          return this.sendError(response, error, 'Impossible de ranger les morceaux')
        }
        // Les morceaux déjà rangés doivent être connus, pour ne pas les ajouter deux fois
        console.error('Ajout interrompu:', error)
        break
      }
    }

    return response.json({ added, refused })
  }

  /**
   * Récupère la playlist des titres aimés
   * @private
   * @param {number} userId - ID de l'utilisateur
   * @returns {Promise<Playlist | null>} Playlist simplifiée, ou null si aucun titre aimé n'est lisible
   */
  private async getLikedPlaylist(userId: number): Promise<Playlist | null> {
    for (const { id, name } of LIKED_PLAYLISTS) {
      try {
        // Un seul élément suffit pour connaître le nombre de titres et l'image
        const page = await youtubeApi.fetchPage<YoutubePlaylistItem>(userId, 'playlistItems', {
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
          url: this.getPlaylistUrl(id),
        }
      } catch (error) {
        // Les autres playlists doivent s'afficher même si celle-ci est refusée
        console.error(`Playlist ${id} indisponible:`, error)
      }
    }

    return null
  }

  /**
   * Indique si YouTube a refusé un morceau en particulier, et non tous les ajouts
   * @private
   */
  private isTrackRefusal(error: unknown): boolean {
    return (
      error instanceof YoutubeError && !error.code && [400, 403, 404].includes(error.status ?? 0)
    )
  }

  /**
   * Donne l'adresse d'une playlist dans YouTube Music
   * @private
   */
  private getPlaylistUrl(id: string): string {
    return `https://music.youtube.com/playlist?list=${encodeURIComponent(id)}`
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
   * Envoie la raison du refus si l'utilisateur peut la comprendre, sinon une erreur 502
   * @private
   */
  private sendError(response: HttpContext['response'], error: unknown, message: string) {
    if (error instanceof YoutubeError && error.code) {
      return response.status(STATUS_BY_CODE[error.code]).json({ error: message, code: error.code })
    }

    console.error(`${message}:`, error)
    return response.badGateway({ error: message })
  }
}
