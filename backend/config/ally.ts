import env from '#start/env'
import { defineConfig, services } from '@adonisjs/ally'

/**
 * Configuration d'Ally (OAuth Social Authentication)
 * Définit les providers OAuth disponibles et leurs paramètres
 * @module allyConfig
 * @description Configuration OAuth pour Google (YouTube Music, lecture seule :
 * le droit de créer des playlists est demandé plus tard, dans youtube_controller.ts)
 * et pour Spotify avec scopes requis pour :
 * - Lecture des emails utilisateur
 * - Lecture des playlists privées et collaboratives
 * - Modification des playlists publiques et privées
 */

const allyConfig = defineConfig({
  google: services.google({
    clientId: env.get('GOOGLE_CLIENT_ID', ''),
    clientSecret: env.get('GOOGLE_CLIENT_SECRET', ''),
    callbackUrl: env.get('GOOGLE_CALLBACK_URL', 'http://127.0.0.1:3333/youtube/callback'),
    // "offline" et "consent" : Google ne donne un refresh token qu'à ces conditions
    accessType: 'offline',
    prompt: 'consent',
    scopes: ['openid', 'userinfo.email', 'https://www.googleapis.com/auth/youtube.readonly']
  }),
  spotify: services.spotify({
    clientId: env.get('SPOTIFY_CLIENT_ID', ''),
    clientSecret: env.get('SPOTIFY_CLIENT_SECRET', ''),
    callbackUrl: env.get('SPOTIFY_CALLBACK_URL', 'http://127.0.0.1:3333/spotify/callback'),
    scopes: [
      'user-read-email', 
      'playlist-read-private', 
      'playlist-read-collaborative',
      'playlist-modify-public',
      'playlist-modify-private'
    ]
  }),
})

export default allyConfig

declare module '@adonisjs/ally/types' {
  interface SocialProviders extends InferSocialProviders<typeof allyConfig> {}
}