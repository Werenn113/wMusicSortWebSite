/*
|--------------------------------------------------------------------------
| Environment variables service
|--------------------------------------------------------------------------
|
| The `Env.create` method creates an instance of the Env service. The
| service validates the environment variables and also cast values
| to JavaScript data types.
|
*/

import { Env } from '@adonisjs/core/env'

/**
 * Service de validation et de typage des variables d'environnement
 * Définit le schéma de toutes les variables requises pour l'application
 * @module env
 * @description Configuration des variables d'environnement avec validation de type
 */

export default await Env.create(new URL('../', import.meta.url), {
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  APP_KEY: Env.schema.string(),
  HOST: Env.schema.string({ format: 'host' }),
  // Adresse publique du site, http://127.0.0.1:3000 par défaut
  APP_URL: Env.schema.string.optional({ format: 'url', tld: false }),
  // Code demandé à l'inscription. Vide : tout le monde peut s'inscrire
  INVITE_CODE: Env.schema.string.optional(),
  LOG_LEVEL: Env.schema.enum.optional(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']),

  /*
  |----------------------------------------------------------
  | Variables for configuring database connection
  |----------------------------------------------------------
  */
  DB_HOST: Env.schema.string({ format: 'host' }),
  DB_PORT: Env.schema.number(),
  DB_USER: Env.schema.string(),
  DB_PASSWORD: Env.schema.string.optional(),
  DB_DATABASE: Env.schema.string(),

  /*
  |----------------------------------------------------------
  | Variables for configuring session package
  |----------------------------------------------------------
  */
  SESSION_DRIVER: Env.schema.enum(['cookie', 'memory', 'redis'] as const),

  REDIS_HOST: Env.schema.string({ format: 'host' }),
  REDIS_PORT: Env.schema.number(),
  REDIS_PASSWORD: Env.schema.string.optional(),
  LIMITER_STORE: Env.schema.enum.optional(['redis', 'memory'] as const),

  /*
  |----------------------------------------------------------
  | Variables for configuring ally package
  |----------------------------------------------------------
  */
  SPOTIFY_CLIENT_ID: Env.schema.string.optional(),
  SPOTIFY_CLIENT_SECRET: Env.schema.string.optional(),
  SPOTIFY_CALLBACK_URL: Env.schema.string.optional(),

  // Optionnelles : sans elles, seule la connexion YouTube Music est indisponible
  GOOGLE_CLIENT_ID: Env.schema.string.optional(),
  GOOGLE_CLIENT_SECRET: Env.schema.string.optional(),
  GOOGLE_CALLBACK_URL: Env.schema.string.optional(),
  YOUTUBE_DAILY_WRITES: Env.schema.number.optional(),

  GEMINI_API_KEY: Env.schema.string(),
  GEMINI_MODEL: Env.schema.string.optional(),
  GEMINI_DAILY_REQUESTS: Env.schema.number.optional(),
})
