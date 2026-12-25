import TrackGenre from '#models/track_genre'
import { external } from '#tests/helpers/external'
import { signUp } from '#tests/helpers/browser'
import { test } from '@japa/runner'

const GEMINI = 'generativelanguage.googleapis.com'

/** Faux Gemini : donne à chaque catégorie demandée le score 80 */
function answerWithGemini() {
  external.answer(GEMINI, ({ body }) => {
    const prompt: string = JSON.parse(body).contents[0].parts[0].text
    const categories: string[] = JSON.parse(prompt.match(/^Catégories : (.*)$/m)![1])
    const tracks: { id: string }[] = JSON.parse(prompt.match(/^Morceaux : (.*)$/m)![1])
    const answer = tracks.map(({ id }) => ({
      id,
      categories: categories.map((name) => ({ name, confidence: 80 })),
    }))
    return { body: { candidates: [{ content: { parts: [{ text: JSON.stringify(answer) }] } }] } }
  })
}

const createTracks = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ id: `t${i}`, name: `Titre ${i}`, artists: ['A'] }))

test.group('Tri par l’IA', () => {
  test('ne redemande à Gemini que les catégories manquantes', async ({ assert }) => {
    const { browser } = await signUp()
    answerWithGemini()
    const sort = (categories: string[]) =>
      browser.send('POST', '/ai/class', { tracks: createTracks(2), categories })

    const first = await sort(['Rock', 'Pop'])
    assert.equal(first.status, 200)
    assert.deepEqual(first.body[0].categories, [
      { name: 'Rock', confidence: 80 },
      { name: 'Pop', confidence: 80 },
    ])

    await sort(['Rock', 'Pop'])
    assert.lengthOf(external.callsTo(GEMINI), 1)

    await sort(['Rock', 'Jazz'])
    assert.lengthOf(external.callsTo(GEMINI), 2)
    const secondPrompt = JSON.parse(external.callsTo(GEMINI)[1].body).contents[0].parts[0].text
    assert.include(secondPrompt, 'Catégories : ["Jazz"]')
    assert.lengthOf(await TrackGenre.all(), 6)
  })

  test('deux tris simultanés ne créent pas de doublons', async ({ assert }) => {
    const { browser } = await signUp()
    answerWithGemini()
    const tracks = createTracks(20)

    const results = await Promise.all(
      [tracks, tracks.toReversed(), tracks].map((list) =>
        browser.send('POST', '/ai/class', { tracks: list, categories: ['Rock', 'Pop'] })
      )
    )

    assert.deepEqual(
      results.map(({ status }) => status),
      [200, 200, 200]
    )
    assert.lengthOf(await TrackGenre.all(), 40)
  })

  test('refuse les demandes trop grosses', async ({ assert }) => {
    const { browser } = await signUp()
    const send = (body: object) => browser.send('POST', '/ai/class', body)

    assert.equal((await send({ tracks: createTracks(51), categories: ['Rock'] })).status, 422)
    const longTitle = [{ id: 't', name: 'x'.repeat(256), artists: ['A'] }]
    assert.equal((await send({ tracks: longTitle, categories: ['Rock'] })).status, 422)
    assert.lengthOf(external.calls, 0)
  })

  test('s’arrête à la limite quotidienne d’appels à Gemini', async ({ assert }) => {
    const { browser } = await signUp()
    answerWithGemini()
    const sort = (category: string) =>
      browser.send('POST', '/ai/class', { tracks: createTracks(1), categories: [category] })

    for (let i = 0; i < 5; i++) assert.equal((await sort(`C${i}`)).status, 200)
    assert.equal((await sort('C5')).status, 429)
    // Un tri déjà en base reste possible
    assert.equal((await sort('C0')).status, 200)
    assert.lengthOf(external.callsTo(GEMINI), 5)
  })
})
