import app from '@adonisjs/core/services/app'
import { SessionCollection } from '@adonisjs/session'

/**
 * Supprime les sessions d'un utilisateur, ce qui le déconnecte de ses appareils
 * Sans effet si le stockage des sessions ne permet pas de les retrouver (cookie)
 * @param {number} userId - Identifiant de l'utilisateur
 * @param {string} [exceptSessionId] - Session à garder, en général celle en cours
 * @returns {Promise<void>}
 */
export async function destroyUserSessions(userId: number, exceptSessionId?: string) {
  const sessions = await app.container.make(SessionCollection)
  if (!sessions.supportsTagging()) return

  const userSessions = await sessions.tagged(String(userId))
  await Promise.all(
    userSessions
      .filter(({ id }) => id !== exceptSessionId)
      .map(({ id }) => sessions.destroy(id))
  )
}
