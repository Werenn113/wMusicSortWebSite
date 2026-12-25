import app from '@adonisjs/core/services/app'
import { defineConfig } from '@adonisjs/core/http'
import proxyAddr from 'proxy-addr'

/**
 * La clé secrète (APP_KEY) est désormais configurée dans config/encryption.ts (AdonisJS 7)
 */

/**
 * Configuration du serveur HTTP
 * Définit les paramètres de comportement du serveur et des cookies
 * @module http
 */
export const http = defineConfig({
  generateRequestId: true,
  allowMethodSpoofing: false,

  /**
   * Enabling async local storage will let you access HTTP context
   * from anywhere inside your application.
   */
  useAsyncLocalStorage: false,

  /**
   * En ligne, les requêtes passent par Caddy, sur le réseau privé de Docker.
   * Seule l'adresse IP transmise par une machine de ce réseau est acceptée.
   */
  trustProxy: proxyAddr.compile(['loopback', 'uniquelocal']),

  /**
   * Manage cookies configuration. The settings for the session id cookie are
   * defined inside the "config/session.ts" file.
   */
  cookie: {
    domain: '',
    path: '/',
    maxAge: '2h',
    httpOnly: true,
    secure: app.inProduction,
    sameSite: 'lax',
  },
})
