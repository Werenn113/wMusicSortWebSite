/**
 * Adresse du backend vue par le navigateur, pour les fenêtres de connexion OAuth.
 *
 * En développement, Google et Spotify renvoient directement vers le backend.
 * En ligne, tout passe par l'adresse du site.
 */
export const BACKEND_URL = import.meta.dev ? 'http://127.0.0.1:3333' : '/api'
