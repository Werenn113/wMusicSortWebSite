import env from '#start/env'
import User from '#models/user'
import { test } from '@japa/runner'
import { Browser, PASSWORD, signUp } from '#tests/helpers/browser'

test.group('Inscription', (group) => {
  group.each.teardown(() => env.set('INVITE_CODE', ''))

  test('crée le compte et connecte l’utilisateur', async ({ assert }) => {
    const { browser } = await signUp()
    const { status, body } = await browser.send('GET', '/auth/user_data')

    assert.equal(status, 200)
    assert.equal(body.email, 'lea@example.com')
    assert.notProperty(body, 'password')
  })

  test('refuse deux comptes dont l’email ne diffère que par les majuscules', async ({ assert }) => {
    await signUp('lea@example.com')
    const { status, body } = await new Browser().send('POST', '/auth/register', {
      username: 'Autre',
      email: 'LEA@Example.com',
      password: PASSWORD,
    })

    assert.equal(status, 422)
    assert.equal(body.errors[0].rule, 'database.unique')
  })

  test('refuse un mot de passe de moins de 8 caractères', async ({ assert }) => {
    const { status } = await new Browser().send('POST', '/auth/register', {
      username: 'Léa',
      email: 'lea@example.com',
      password: '1234567',
    })
    assert.equal(status, 422)
  })

  test('demande le code d’invitation quand il est configuré', async ({ assert }) => {
    env.set('INVITE_CODE', 'amis-2026')
    const browser = new Browser()
    const datas = { username: 'Léa', email: 'lea@example.com', password: PASSWORD }

    assert.deepEqual((await browser.send('GET', '/auth/registration')).body, {
      inviteRequired: true,
    })

    for (const inviteCode of [undefined, '', 'faux', ['amis-2026', 'x']]) {
      const { status, body } = await browser.send('POST', '/auth/register', {
        ...datas,
        inviteCode,
      })
      assert.equal(status, 422)
      assert.equal(body.errors[0].field, 'inviteCode')
    }
    assert.lengthOf(await User.all(), 0)

    const accepted = await browser.send('POST', '/auth/register', {
      ...datas,
      inviteCode: 'amis-2026',
    })
    assert.equal(accepted.status, 201)
  })
})

test.group('Connexion', () => {
  test('accepte l’email avec des majuscules', async ({ assert }) => {
    await signUp()
    const { status } = await new Browser().send('POST', '/auth/login', {
      email: 'Lea@Example.com',
      password: PASSWORD,
    })
    assert.equal(status, 200)
  })

  test('bloque après 10 essais sur le même compte, mais pas les autres comptes', async ({
    assert,
  }) => {
    await signUp('lea@example.com')
    await signUp('tom@example.com')
    const browser = new Browser()
    const login = (email: string, password: string) =>
      browser.send('POST', '/auth/login', { email, password })

    for (let i = 0; i < 10; i++) {
      assert.equal((await login('lea@example.com', 'mauvais')).status, 400)
    }
    // Même le bon mot de passe est refusé, et les majuscules ne contournent pas la limite
    assert.equal((await login('LEA@example.com', PASSWORD)).status, 429)
    assert.equal((await login('tom@example.com', PASSWORD)).status, 200)
  })

  test('refuse les pages protégées sans connexion', async ({ assert }) => {
    for (const path of ['/auth/user_data', '/youtube/playlists', '/youtube/quota']) {
      assert.equal((await new Browser().send('GET', path)).status, 401)
    }
    assert.equal((await new Browser().send('POST', '/ai/class', {})).status, 401)
  })

  test('changer de mot de passe déconnecte les autres appareils', async ({ assert }) => {
    const { browser } = await signUp()
    const other = new Browser()
    await other.send('POST', '/auth/login', { email: 'lea@example.com', password: PASSWORD })

    const { status } = await browser.send('PUT', '/auth/password', {
      currentPassword: PASSWORD,
      newPassword: 'nouveaumotdepasse',
    })

    assert.equal(status, 200)
    assert.equal((await browser.send('GET', '/auth/user_data')).status, 200)
    assert.equal((await other.send('GET', '/auth/user_data')).status, 401)
  })
})

test('health vérifie la base et Redis', async ({ assert }) => {
  const { status, body } = await new Browser().send('GET', '/health')
  assert.equal(status, 200)
  assert.deepEqual(body, { status: 'ok' })
})
