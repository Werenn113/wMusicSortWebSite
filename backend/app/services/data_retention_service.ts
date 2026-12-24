import ConnectedAccount from '#models/connected_account'
import Track from '#models/track'
import youtubeApi, { YoutubeError } from '#services/youtube_api_service'
import logger from '@adonisjs/core/services/logger'
import { DateTime } from 'luxon'

/** YouTube interdit de garder ses données plus de 30 jours sans les actualiser */
const TRACK_RETENTION_DAYS = 30

/** Un accès retiré depuis le compte Google doit être effacé ici en moins de 30 jours */
const ACCOUNT_CHECK_DAYS = 7

/**
 * Applique les durées de conservation annoncées dans la page de confidentialité
 * - efface les morceaux qui n'ont pas été actualisés depuis 30 jours, avec leurs scores (CASCADE)
 * - vérifie les comptes YouTube inactifs, et efface ceux dont l'accès a été retiré
 * @returns {Promise<void>}
 */
export async function applyDataRetention(): Promise<void> {
  await Track.query()
    .where('updated_at', '<', DateTime.now().minus({ days: TRACK_RETENTION_DAYS }).toSQL())
    .delete()

  const accounts = await ConnectedAccount.query()
    .where('provider', 'youtube')
    .where('updated_at', '<', DateTime.now().minus({ days: ACCOUNT_CHECK_DAYS }).toSQL())

  for (const account of accounts) {
    try {
      await youtubeApi.refreshToken(account)
    } catch (error) {
      // Accès retiré : refreshToken a déjà effacé le compte
      if (error instanceof YoutubeError && error.code === 'reconnect_required') continue
      logger.error({ err: error }, `Compte relié ${account.id} non vérifié`)
    }
  }
}
