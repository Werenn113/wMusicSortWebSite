import ConnectedAccount from '#models/connected_account'
import Track from '#models/track'
import TrackGenre from '#models/track_genre'
import User from '#models/user'
import { applyDataRetention } from '#services/data_retention_service'
import { external } from '#tests/helpers/external'
import { PASSWORD, linkYoutube, signUp } from '#tests/helpers/browser'
import db from '@adonisjs/lucid/services/db'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'

test.group('Compte YouTube', () => {
  test('chiffre les tokens en base', async ({ assert }) => {
    const { userId } = await signUp()
    await linkYoutube(userId)

    const row = await db.from('connected_accounts').firstOrFail()
    assert.notInclude(row.access_token, 'jeton')
    assert.notInclude(row.refresh_token, 'jeton')

    const account = await ConnectedAccount.firstOrFail()
    assert.equal(account.accessToken, 'jeton-acces')
    assert.equal(account.refreshToken, 'jeton-longue-duree')
  })

  test('demande de relier le compte si les tokens sont illisibles', async ({ assert }) => {
    const { browser, userId } = await signUp()
    await linkYoutube(userId)
    await db.from('connected_accounts').update({ access_token: 'illisible', refresh_token: 'x' })

    const { status, body } = await browser.send('GET', '/youtube/playlists')
    assert.equal(status, 403)
    assert.equal(body.code, 'reconnect_required')
    assert.lengthOf(await ConnectedAccount.all(), 0)
  })

  test('déconnecter le compte retire l’accès chez Google', async ({ assert }) => {
    const { browser, userId } = await signUp()
    await linkYoutube(userId)
    external.answer('/revoke', () => ({}))

    assert.equal((await browser.send('POST', '/youtube/logout')).status, 200)
    assert.equal(external.callsTo('/revoke')[0].body, 'token=jeton-longue-duree')
    assert.lengthOf(await ConnectedAccount.all(), 0)
  })

  test('supprimer son compte retire aussi l’accès, même si Google est en panne', async ({
    assert,
  }) => {
    const { browser, userId } = await signUp()
    await linkYoutube(userId)
    external.answer('/revoke', () => ({ status: 503 }))

    const { status } = await browser.send('DELETE', '/auth/delete_user', {
      currentPassword: PASSWORD,
    })
    assert.equal(status, 200)
    assert.lengthOf(external.callsTo('/revoke'), 1)
    assert.lengthOf(await User.all(), 0)
    assert.lengthOf(await ConnectedAccount.all(), 0)
  })
})

test.group('Création de playlists', () => {
  test('s’arrête à la limite quotidienne', async ({ assert }) => {
    const { browser, userId } = await signUp()
    await linkYoutube(userId)
    external.answer('/youtube/v3/', () => ({ body: { id: 'PL1' } }))

    assert.equal((await browser.send('POST', '/youtube/playlists', { name: 'Rock' })).status, 201)
    const tracks = await browser.send('POST', '/youtube/playlists/PL1/tracks', {
      trackIds: ['a', 'b', 'c'],
    })
    assert.deepEqual(tracks.body, { added: ['a', 'b'], refused: [] })

    const refused = await browser.send('POST', '/youtube/playlists', { name: 'Pop' })
    assert.equal(refused.status, 429)
    assert.equal(refused.body.code, 'quota_reached')
  })
})

test.group('Conservation des données', () => {
  test('efface les morceaux après 30 jours, avec leurs scores', async ({ assert }) => {
    const createTrack = async (providerId: string, days: number) => {
      const track = await Track.create({ providerId, title: 'T', artists: ['A'] })
      await TrackGenre.create({ trackId: track.id, categoryName: 'Rock', confidence: 80 })
      await db
        .from('tracks')
        .where('id', track.id)
        .update({ updated_at: DateTime.now().minus({ days }).toJSDate() })
    }
    await createTrack('ancien', 31)
    await createTrack('recent', 29)

    await applyDataRetention()

    assert.deepEqual(
      (await Track.all()).map(({ providerId }) => providerId),
      ['recent']
    )
    assert.lengthOf(await TrackGenre.all(), 1)
  })

  test('efface les comptes dont l’accès a été retiré chez Google', async ({ assert }) => {
    const revoked = await linkYoutube((await signUp('lea@example.com')).userId)
    const active = await linkYoutube((await signUp('tom@example.com')).userId)
    await revoked.merge({ refreshToken: 'retire' }).save()
    await db
      .from('connected_accounts')
      .update({ updated_at: DateTime.now().minus({ days: 8 }).toJSDate() })
    external.answer('/token', ({ body }) =>
      body.includes('refresh_token=retire')
        ? { status: 400, body: { error: 'invalid_grant' } }
        : { body: { access_token: 'nouveau', expires_in: 3600 } }
    )

    await applyDataRetention()

    const accounts = await ConnectedAccount.all()
    assert.deepEqual(
      accounts.map(({ id }) => id),
      [active.id]
    )
    assert.equal(accounts[0].accessToken, 'nouveau')
  })
})
