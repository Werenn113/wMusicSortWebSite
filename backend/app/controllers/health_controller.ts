import type { HttpContext } from '@adonisjs/core/http'
import redis from '@adonisjs/redis/services/main'
import db from '@adonisjs/lucid/services/db'

/**
 * Contrôleur utilisé par Docker pour savoir si le backend fonctionne
 * @class HealthController
 */
export default class HealthController {
  /**
   * Vérifie que PostgreSQL et Redis répondent
   * @param {HttpContext} context - Contexte HTTP contenant response
   * @returns {Promise<void>} JSON { status: 'ok' }, ou une erreur 500
   */
  async check({ response }: HttpContext) {
    await Promise.all([db.rawQuery('SELECT 1'), redis.ping()])
    return response.ok({ status: 'ok' })
  }
}
