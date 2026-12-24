/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import router from '@adonisjs/core/services/router'
import { middleware } from './kernel.js'

// Controllers
import AuthController from '#controllers/auth_controller'
import SpotifyController from '#controllers/spotify_controller'
import YoutubeController from '#controllers/youtube_controller'
import GeminiController from '#controllers/gemini_controller'

/*
|--------------------------------------------------------------------------
| Authentication Routes
|--------------------------------------------------------------------------
| Routes pour la gestion de l'authentification des utilisateurs
| - Routes publiques : inscription et connexion
| - Routes protégées : déconnexion, suppression de compte, données utilisateur, mot de passe
*/
router
  .group(() => {
    // Public routes
    router.post('/register', [AuthController, 'register'])
    router.post('/login', [AuthController, 'login'])

    // Protected routes
    router
      .group(() => {
        router.post('/logout', [AuthController, 'logout'])
        router.post('/logout_all', [AuthController, 'logoutAll'])
        router.delete('/delete_user', [AuthController, 'delete_user'])
        router.get('/user_data', [AuthController, 'userData'])
        router.put('/user_data', [AuthController, 'updateUserData'])
        router.put('/password', [AuthController, 'updatePassword'])
      })
      .use(middleware.auth())
  })
  .prefix('/auth')

/*
|--------------------------------------------------------------------------
| Spotify Integration Routes
|--------------------------------------------------------------------------
| Routes pour l'intégration avec l'API Spotify
| Toutes les routes sont protégées par le middleware d'authentification
| - /link : Initie la connexion OAuth avec Spotify
| - /callback : Gère le retour OAuth de Spotify
| - /status : Vérifie l'état de la connexion Spotify
| - /logout : Déconnecte le compte Spotify
| - /playlists : Récupère les playlists de l'utilisateur
| - /tracks/:playlistId : Récupère les morceaux d'une playlist
*/
router
  .group(() => {
    router.get('/link', [SpotifyController, 'redirect'])
    router.get('/callback', [SpotifyController, 'callback'])
    router.get('/status', [SpotifyController, 'status'])
    router.post('/logout', [SpotifyController, 'logout'])
    router.get('/playlists', [SpotifyController, 'getUserPlaylists'])
    router.get('/tracks/:playlistId', [SpotifyController, 'getPlaylistTracks'])
  })
  .prefix('/spotify')
  .use(middleware.auth())

/*
|--------------------------------------------------------------------------
| YouTube Music Integration Routes
|--------------------------------------------------------------------------
| Mêmes routes que pour Spotify, avec les playlists du compte Google, et :
| - /quota : Donne le nombre d'ajouts encore possibles aujourd'hui
| - POST /playlists : Crée une playlist privée
| - POST /playlists/:playlistId/tracks : Range des morceaux dans une playlist
*/
router
  .group(() => {
    router.get('/link', [YoutubeController, 'redirect'])
    router.get('/callback', [YoutubeController, 'callback'])
    router.get('/status', [YoutubeController, 'status'])
    router.post('/logout', [YoutubeController, 'logout'])
    router.get('/playlists', [YoutubeController, 'getUserPlaylists'])
    router.get('/tracks/:playlistId', [YoutubeController, 'getPlaylistTracks'])
    router.get('/quota', [YoutubeController, 'getQuota'])
    router.post('/playlists', [YoutubeController, 'createPlaylist'])
    router.post('/playlists/:playlistId/tracks', [YoutubeController, 'addTracks'])
  })
  .prefix('/youtube')
  .use(middleware.auth())

/*
|--------------------------------------------------------------------------
| AI Routes
|--------------------------------------------------------------------------
| Routes pour l'intégration avec l'API Google Gemini AI
| - /test : Route de test pour vérifier la connexion à l'API
|   Accepte un prompt personnalisé dans le body: { "prompt": "votre question" }
*/
router
  .group(() => {
    router.post('/class', [GeminiController, 'classTracks'])
  })
  .prefix('/ai')
  .use(middleware.auth())