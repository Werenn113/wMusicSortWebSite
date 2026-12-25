import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Migration pour n'autoriser qu'un score par morceau et par catégorie
 * @class AddUniqueToTrackGenresTable
 * @extends {BaseSchema}
 */
export default class extends BaseSchema {
  protected tableName = 'track_genres'

  /**
   * Exécute la migration : garde le score le plus récent de chaque doublon,
   * puis ajoute la contrainte d'unicité
   * @returns {Promise<void>}
   */
  async up() {
    this.schema.raw(
      `DELETE FROM track_genres older USING track_genres newer
       WHERE older.track_id = newer.track_id
         AND older.category_name = newer.category_name
         AND older.id < newer.id`
    )
    this.schema.alterTable(this.tableName, (table) => {
      table.unique(['track_id', 'category_name'])
    })
  }

  /**
   * Annule la migration : retire la contrainte
   * @returns {Promise<void>}
   */
  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropUnique(['track_id', 'category_name'])
    })
  }
}
