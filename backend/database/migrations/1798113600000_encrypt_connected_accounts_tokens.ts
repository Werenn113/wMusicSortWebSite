import encryption from '@adonisjs/core/services/encryption'
import { BaseSchema } from '@adonisjs/lucid/schema'
import type { QueryClientContract } from '@adonisjs/lucid/types/database'

/**
 * Migration pour chiffrer les tokens OAuth déjà enregistrés
 * Les nouveaux sont chiffrés par le modèle ConnectedAccount, avec APP_KEY
 * @class EncryptConnectedAccountsTokens
 * @extends {BaseSchema}
 */
export default class extends BaseSchema {
  protected tableName = 'connected_accounts'

  /**
   * Exécute la migration : chiffre les tokens
   * @returns {Promise<void>}
   */
  async up() {
    this.defer((db) => this.convertTokens(db, (token) => encryption.encrypt(token)))
  }

  /**
   * Annule la migration : remet les tokens en clair
   * @returns {Promise<void>}
   */
  async down() {
    this.defer((db) => this.convertTokens(db, (token) => encryption.decrypt<string>(token) ?? ''))
  }

  private async convertTokens(db: QueryClientContract, convert: (token: string) => string) {
    const accounts = await db.from(this.tableName).select('id', 'access_token', 'refresh_token')

    for (const account of accounts) {
      await db
        .from(this.tableName)
        .where('id', account.id)
        .update({
          access_token: convert(account.access_token),
          refresh_token: convert(account.refresh_token),
        })
    }
  }
}
