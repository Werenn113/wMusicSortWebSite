import env from '#start/env'
import ConnectedAccount from '#models/connected_account'
import { DateTime } from 'luxon'

/** Navigateur minimal : appelle le backend et garde ses cookies */
export class Browser {
  private cookies = new Map<string, string>()

  async send(method: string, path: string, body?: object) {
    const response = await fetch(`http://127.0.0.1:${env.get('PORT')}${path}`, {
      method,
      redirect: 'manual',
      headers: {
        'content-type': 'application/json',
        'cookie': [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; '),
      },
      body: body && JSON.stringify(body),
    })

    for (const cookie of response.headers.getSetCookie()) {
      const [, name, value] = cookie.match(/^([^=]+)=([^;]*)/)!
      this.cookies.set(name, value)
    }

    const text = await response.text()
    return { status: response.status, body: text.startsWith('<') ? text : text && JSON.parse(text) }
  }
}

export const PASSWORD = 'motdepasse'

/** Inscrit un utilisateur, et renvoie son navigateur connecté */
export async function signUp(email = 'lea@example.com') {
  const browser = new Browser()
  const { body } = await browser.send('POST', '/auth/register', {
    username: 'Léa',
    email,
    password: PASSWORD,
  })
  return { browser, userId: body.user.id as number }
}

/** Relie un compte YouTube à un utilisateur */
export function linkYoutube(userId: number, expiresAt = DateTime.now().plus({ hours: 1 })) {
  return ConnectedAccount.create({
    userId,
    provider: 'youtube',
    providerUserId: 'google-1',
    accessToken: 'jeton-acces',
    refreshToken: 'jeton-longue-duree',
    expiresAt,
  })
}
