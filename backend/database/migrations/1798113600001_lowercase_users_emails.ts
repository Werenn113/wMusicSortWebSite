import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Migration pour enregistrer les emails en minuscules
 * Sans elle, a@example.com et A@example.com donnaient deux comptes
 * @class LowercaseUsersEmails
 * @extends {BaseSchema}
 */
export default class extends BaseSchema {
  protected tableName = 'users'

  /**
   * Exécute la migration : met les emails en minuscules
   * @returns {Promise<void>}
   * @throws {Error} Si deux comptes ne diffèrent que par les majuscules
   */
  async up() {
    this.defer(async (db) => {
      const { rows } = await db.rawQuery(
        `SELECT string_agg(id::text, ', ' ORDER BY id) AS ids FROM users
         GROUP BY lower(email) HAVING count(*) > 1`
      )
      if (rows.length > 0) {
        const ids = rows.map((row: { ids: string }) => row.ids).join(' / ')
        throw new Error(
          `Des comptes ont le même email, aux majuscules près (id ${ids}). Supprime ceux en trop, puis relance la migration.`
        )
      }

      await db.rawQuery('UPDATE users SET email = lower(email) WHERE email <> lower(email)')
    })
  }

  /**
   * Rien à annuler : les majuscules d'origine ne sont pas conservées
   * @returns {Promise<void>}
   */
  async down() {}
}
