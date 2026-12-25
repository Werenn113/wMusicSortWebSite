import ConnectedAccount from '#models/connected_account'
import env from '#start/env'
import redis from '@adonisjs/redis/services/main'
import type { GoogleRefreshResponse, YoutubeErrorBody, YoutubePage } from '#types/youtube'
import { DateTime } from 'luxon'
import { setTimeout as sleep } from 'node:timers/promises'

/**
 * Raison d'un refus que l'utilisateur peut comprendre ou résoudre
 * - reconnect_required : le compte n'est pas ou plus relié
 * - permission_required : le compte est relié en lecture seule
 * - channel_required : le compte Google n'a pas de chaîne YouTube
 * - quota_reached : la limite quotidienne de l'API est atteinte
 * - playlist_missing : la playlist n'existe pas ou plus
 */
export type YoutubeErrorCode =
  | 'reconnect_required'
  | 'permission_required'
  | 'channel_required'
  | 'quota_reached'
  | 'playlist_missing'

/**
 * Erreur renvoyée par l'API YouTube, ou levée avant de l'appeler
 */
export class YoutubeError extends Error {
  constructor(
    message: string,
    readonly code?: YoutubeErrorCode,
    readonly status?: number
  ) {
    super(message)
  }
}

/**
 * Ajouts autorisés par jour, pour tous les utilisateurs réunis
 * Google accorde 10 000 unités par jour à l'app, et chaque ajout en coûte 50.
 * Le reste (500 unités) est gardé pour continuer à lire les playlists.
 */
const DEFAULT_DAILY_WRITES = 190

/** Attentes avant de réessayer un ajout que YouTube a refusé temporairement */
const RETRY_DELAYS_MS = [500, 1500]

/** Raisons de refus de l'API YouTube, avec leur code */
const CODES_BY_REASON: Record<string, YoutubeErrorCode> = {
  insufficientPermissions: 'permission_required',
  ACCESS_TOKEN_SCOPE_INSUFFICIENT: 'permission_required',
  youtubeSignupRequired: 'channel_required',
  quotaExceeded: 'quota_reached',
  dailyLimitExceeded: 'quota_reached',
  playlistNotFound: 'playlist_missing',
}

/**
 * Service d'accès à l'API YouTube : token du compte relié, lecture, et ajouts limités par jour
 * @class YoutubeApiService
 */
class YoutubeApiService {
  /**
   * URL de base de l'API YouTube
   * @private
   * @type {string}
   */
  private baseApiUrl = 'https://www.googleapis.com/youtube/v3'

  /**
   * Récupère le compte YouTube connecté d'un utilisateur
   * @param {number} userId - ID de l'utilisateur
   * @returns {Promise<ConnectedAccount | null>} Compte connecté, ou null
   */
  findAccount(userId: number): Promise<ConnectedAccount | null> {
    return ConnectedAccount.query().where('user_id', userId).where('provider', 'youtube').first()
  }

  /**
   * Retire à l'app son accès au compte Google, puis efface le compte relié
   * @param {ConnectedAccount} account - Compte YouTube relié
   * @returns {Promise<void>}
   */
  async disconnect(account: ConnectedAccount): Promise<void> {
    const token = account.refreshToken ?? account.accessToken
    if (token) {
      try {
        const revokeResponse = await fetch('https://oauth2.googleapis.com/revoke', {
          method: 'POST',
          body: new URLSearchParams({ token }),
          signal: AbortSignal.timeout(5000),
        })
        // 400 : l'accès avait déjà été retiré
        if (!revokeResponse.ok && revokeResponse.status !== 400) {
          throw new Error(`Revoke Error (${revokeResponse.status})`)
        }
      } catch (error) {
        // Le compte est effacé même si Google ne répond pas
        console.error('Accès Google non révoqué:', error)
      }
    }

    await account.delete()
  }

  /**
   * Récupère toutes les pages d'une liste de l'API YouTube
   * @param {number} userId - ID de l'utilisateur
   * @param {string} resource - Ressource à lister (ex: 'playlists')
   * @param {Record<string, string>} params - Paramètres de la requête
   * @returns {Promise<T[]>} Éléments de toutes les pages
   * @throws {YoutubeError} Si le compte n'est plus connecté ou si l'API renvoie une erreur
   */
  async fetchAllPages<T>(
    userId: number,
    resource: string,
    params: Record<string, string>
  ): Promise<T[]> {
    const results: T[] = []
    let pageToken: string | undefined

    do {
      const page = await this.fetchPage<T>(userId, resource, {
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
   * @param {number} userId - ID de l'utilisateur
   * @param {string} resource - Ressource à lister (ex: 'playlists')
   * @param {Record<string, string>} params - Paramètres de la requête
   * @returns {Promise<YoutubePage<T>>} Page de résultats
   * @throws {YoutubeError} Si le compte n'est plus connecté ou si l'API renvoie une erreur
   */
  async fetchPage<T>(
    userId: number,
    resource: string,
    params: Record<string, string>
  ): Promise<YoutubePage<T>> {
    const accessToken = await this.getValidToken(userId)
    const apiResponse = await fetch(
      `${this.baseApiUrl}/${resource}?${new URLSearchParams(params)}`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    )

    if (!apiResponse.ok) {
      const errorBody = await apiResponse.text()
      // Un compte Google sans chaîne YouTube n'a aucune playlist
      if (apiResponse.status === 404 && errorBody.includes('channelNotFound')) return {}
      throw this.toError(apiResponse.status, errorBody)
    }

    return (await apiResponse.json()) as YoutubePage<T>
  }

  /**
   * Ajoute un élément avec l'API YouTube, en réessayant si le refus est temporaire
   * @param {number} userId - ID de l'utilisateur
   * @param {string} resource - Ressource à créer (ex: 'playlists')
   * @param {Record<string, object>} body - Contenu, dont les clés sont les "parts" de l'API
   * @returns {Promise<T>} Élément créé
   * @throws {YoutubeError} Si la limite du jour est atteinte ou si l'API renvoie une erreur
   */
  async insert<T>(userId: number, resource: string, body: Record<string, object>): Promise<T> {
    const query = new URLSearchParams({ part: Object.keys(body).join(',') })

    for (let attempt = 0; ; attempt++) {
      const { remaining } = await this.getQuota()
      if (remaining === 0) {
        throw new YoutubeError('Limite quotidienne de YouTube atteinte', 'quota_reached')
      }

      const accessToken = await this.getValidToken(userId)
      const apiResponse = await fetch(`${this.baseApiUrl}/${resource}?${query}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      })

      if (apiResponse.ok) {
        await this.countWrite()
        return (await apiResponse.json()) as T
      }

      const error = this.toError(apiResponse.status, await apiResponse.text())
      // Sans l'autorisation, rien n'a été facturé
      if (error.code !== 'permission_required') await this.countWrite()

      // YouTube répond parfois 409 quand les ajouts s'enchaînent,
      // et 404 juste après la création d'une playlist
      const isTemporary =
        error.code === 'playlist_missing' ||
        (!error.code && [409, 429, 500, 502, 503].includes(apiResponse.status))
      const delay = RETRY_DELAYS_MS[attempt]
      if (!isTemporary || delay === undefined) throw error

      await sleep(delay)
    }
  }

  /**
   * Donne le nombre d'ajouts encore possibles aujourd'hui, et l'heure de remise à zéro
   * @returns {Promise<{ remaining: number, resetAt: string }>} Ajouts restants, et date ISO
   */
  async getQuota(): Promise<{ remaining: number; resetAt: string }> {
    const used = Number(await redis.get(this.getQuotaKey()))
    const limit = env.get('YOUTUBE_DAILY_WRITES', DEFAULT_DAILY_WRITES)

    return {
      remaining: Math.max(0, limit - used),
      resetAt: this.getQuotaDay().plus({ days: 1 }).toUTC().toISO()!,
    }
  }

  /**
   * Compte un ajout dans la limite du jour
   * @private
   */
  private async countWrite() {
    const key = this.getQuotaKey()
    await redis.incr(key)
    await redis.expire(key, 60 * 60 * 48)
  }

  /**
   * Clé Redis du compteur du jour
   * @private
   */
  private getQuotaKey(): string {
    return `youtube:writes:${this.getQuotaDay().toISODate()}`
  }

  /**
   * Début du jour en cours pour Google, qui remet les quotas à zéro à minuit en Californie
   * @private
   */
  private getQuotaDay(): DateTime {
    return DateTime.now().setZone('America/Los_Angeles').startOf('day')
  }

  /**
   * Transforme une réponse d'erreur de l'API YouTube en YoutubeError
   * @private
   */
  private toError(status: number, errorBody: string): YoutubeError {
    const reasons: string[] = []
    try {
      const { error } = JSON.parse(errorBody) as YoutubeErrorBody
      for (const { reason } of [...(error?.errors ?? []), ...(error?.details ?? [])]) {
        if (reason) reasons.push(reason)
      }
    } catch {
      // Le corps n'est pas toujours du JSON : le statut suffit alors
    }

    const code = reasons.map((reason) => CODES_BY_REASON[reason]).find(Boolean)
    return new YoutubeError(`YouTube API Error (${status}): ${errorBody}`, code, status)
  }

  /**
   * Obtient un token d'accès valide pour l'API YouTube
   * Rafraîchit le token s'il expire dans moins de 60 secondes
   * @private
   * @param {number} userId - ID de l'utilisateur
   * @returns {Promise<string>} Token d'accès valide
   * @throws {YoutubeError} Si le compte n'est pas ou plus connecté
   */
  private async getValidToken(userId: number): Promise<string> {
    const account = await this.findAccount(userId)
    if (!account) throw new YoutubeError('Aucun compte YouTube connecté', 'reconnect_required')

    const isValid = account.expiresAt && account.expiresAt > DateTime.now().plus({ seconds: 60 })
    if (isValid && account.accessToken) return account.accessToken

    return this.refreshToken(account)
  }

  /**
   * Demande à Google un nouveau token d'accès
   * Efface le compte relié si l'utilisateur a retiré son accès
   * @param {ConnectedAccount} account - Compte YouTube relié
   * @returns {Promise<string>} Nouveau token d'accès
   * @throws {YoutubeError} Si le compte n'est plus connecté
   */
  async refreshToken(account: ConnectedAccount): Promise<string> {
    // Illisible si APP_KEY a changé
    if (!account.refreshToken) {
      await account.delete()
      throw new YoutubeError('La connexion à YouTube a expiré', 'reconnect_required')
    }

    const refreshResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: account.refreshToken,
        client_id: env.get('GOOGLE_CLIENT_ID', ''),
        client_secret: env.get('GOOGLE_CLIENT_SECRET', ''),
      }),
    })

    if (!refreshResponse.ok) {
      const errorBody = await refreshResponse.text()
      // Accès révoqué, ou expiré (après 7 jours quand l'app Google est en mode test)
      if (errorBody.includes('invalid_grant')) {
        await account.delete()
        throw new YoutubeError('La connexion à YouTube a expiré', 'reconnect_required')
      }
      throw new Error(`Refresh Token Error (${refreshResponse.status}): ${errorBody}`)
    }

    const data = (await refreshResponse.json()) as GoogleRefreshResponse
    account.accessToken = data.access_token
    account.expiresAt = DateTime.now().plus({ seconds: data.expires_in })
    await account.save()

    return data.access_token
  }
}

export default new YoutubeApiService()
