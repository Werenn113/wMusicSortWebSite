/** Requête reçue par un faux service */
export interface ExternalCall {
  url: string
  method: string
  body: string
}

type Answer = { status?: number; body?: unknown }

/**
 * Remplace Google, YouTube et Gemini pendant les tests
 * Une requête sans réponse prévue fait échouer l'appel : rien ne part vraiment sur Internet
 */
class ExternalServices {
  calls: ExternalCall[] = []
  private answers: { url: string; answer: (call: ExternalCall) => Answer }[] = []

  /** Prévoit la réponse aux adresses qui contiennent ce texte. La dernière ajoutée l'emporte */
  answer(url: string, answer: (call: ExternalCall) => Answer) {
    this.answers.unshift({ url, answer })
  }

  /** Requêtes reçues dont l'adresse contient ce texte */
  callsTo(url: string) {
    return this.calls.filter((call) => call.url.includes(url))
  }

  /** Active les faux services, et renvoie la fonction qui les retire */
  install() {
    const realFetch = globalThis.fetch
    this.calls = []
    this.answers = []

    globalThis.fetch = async (input, init) => {
      const request = new Request(input, init)
      if (new URL(request.url).hostname === '127.0.0.1') return realFetch(input, init)

      const call = { url: request.url, method: request.method, body: await request.text() }
      this.calls.push(call)

      const match = this.answers.find(({ url }) => call.url.includes(url))
      if (!match) throw new Error(`Requête externe non prévue : ${call.method} ${call.url}`)

      const { status = 200, body = {} } = match.answer(call)
      return Response.json(body, { status })
    }

    return () => {
      globalThis.fetch = realFetch
    }
  }
}

export const external = new ExternalServices()
