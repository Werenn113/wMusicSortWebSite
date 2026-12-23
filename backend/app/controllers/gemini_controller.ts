import type { HttpContext } from '@adonisjs/core/http'
import music_classifier_service from "#services/music_classifier_service"
import vine from '@vinejs/vine'
import { ApiError } from '@google/genai'

/**
 * Valide les données envoyées à la classification
 */
const classTracksValidator = vine.compile(
  vine.object({
    tracks: vine.array(
      vine.object({
        id: vine.string(),
        name: vine.string(),
        artists: vine.array(vine.string())
      })
    ).minLength(1),
    categories: vine.array(vine.string().trim().minLength(1).maxLength(255)).minLength(1).distinct()
  })
)

/**
 * Contrôleur pour interagir avec l'API Google Gemini AI
 * @class GeminiController
 */
export default class GeminiController {
  /**
   * Classe une liste de musiques dans des catégories prédéfinies en utilisant l'IA Gemini
   * 
   * @param {HttpContext} context - Le contexte HTTP d'AdonisJS
   * @param {object} context.request - L'objet de requête HTTP
   * @param {object} context.response - L'objet de réponse HTTP
   * @returns {Promise<void>} Retourne une réponse JSON avec les musiques classées par catégorie
   * 
   * @description
   * Cette méthode reçoit une liste de musiques et une liste de catégories, puis utilise
   * l'API Google Gemini AI pour assigner automatiquement la catégorie la plus pertinente
   * à chaque musique.
   * 
   * @example
   * // Format de la requête attendu :
   * {
   *   tracks: [
   *     { id: "1", name: "Song Name", artists: ["Artist Name"] }
   *   ],
   *   categories: ["Rock", "Pop", "Jazz", "Autre"]
   * }
   * 
   * // Format de la réponse en cas de succès :
   * [
   *   { id: "1", title: "Song Name", artists: ["Artist Name"], categories: [{ name: "Rock", confidence: 95 }] }
   * ]
   * 
   * @throws {ValidationException} 422 si la liste des musiques ou des catégories est manquante ou invalide
   * @throws {ServiceUnavailable} 503 si Gemini est surchargé ou si le quota est atteint
   * @throws {BadGateway} 502 si l'appel à l'API Gemini échoue
   */
  public async classTracks({ request, response }: HttpContext) {
    const { tracks, categories } = await request.validateUsing(classTracksValidator)

    try {
      const result = await music_classifier_service.classTracks(tracks, categories)

      return response.ok(result)
    } catch (error) {
      console.error('Erreur lors de la classification:', error)

      if (error instanceof ApiError && [429, 503].includes(error.status)) {
        return response.serviceUnavailable({
          success: false,
          error: 'Gemini est surchargé ou le quota est atteint'
        })
      }

      return response.badGateway({
        success: false,
        error: "Erreur de classification",
        detail: error instanceof Error ? error.message : 'Unknown error'
      })
    }
  }
}