/*
|--------------------------------------------------------------------------
| Limites de requêtes
|--------------------------------------------------------------------------
|
| Au-delà de ces limites, le backend répond 429 (Too Many Requests).
|
*/

import limiter from '@adonisjs/limiter/services/main'

/** Connexion et inscription : freine les robots, quel que soit le compte visé */
export const throttleGuests = limiter.define('guests', ({ request }) =>
  limiter.allowRequests(60).every('15 minutes').usingKey(request.ip())
)

/** Connexion : empêche d'essayer beaucoup de mots de passe sur un même compte */
export const throttleLogin = limiter.define('login', ({ request }) => {
  const email = String(request.input('email', '')).trim().toLowerCase().slice(0, 254)
  return limiter.allowRequests(10).every('15 minutes').usingKey(`${request.ip()}_${email}`)
})

/** Actions qui demandent le mot de passe actuel */
export const throttlePassword = limiter.define('password', ({ auth }) =>
  limiter.allowRequests(10).every('15 minutes').usingKey(auth.user!.id)
)

/** Tri par l'IA : un lot de 50 titres par requête, soit 3 000 titres par heure */
export const throttleAi = limiter.define('ai', ({ auth }) =>
  limiter.allowRequests(60).every('1 hour').usingKey(auth.user!.id)
)

/** Lecture et création de playlists : protège le quota YouTube, commun à tous */
export const throttleYoutube = limiter.define('youtube', ({ auth }) =>
  limiter.allowRequests(300).every('1 hour').usingKey(auth.user!.id)
)
