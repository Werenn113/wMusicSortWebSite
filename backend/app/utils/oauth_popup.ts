/**
 * Construit la page affichée dans la popup à la fin d'une authentification OAuth
 * Elle prévient la fenêtre parente du résultat, puis se ferme si un délai est donné
 * @param {string} type - Type du message envoyé à la fenêtre parente (ex: 'spotify-auth')
 * @param {object} options - Contenu de la page (jamais de texte venant de l'URL)
 * @returns {string} Page HTML
 */
export function renderOauthPopup(
  type: string,
  options: {
    title: string
    message: string
    result: { success: boolean; error?: string }
    closeDelay?: number
  }
): string {
  // "<" est échappé pour qu'aucune valeur ne puisse fermer la balise <script>
  const payload = JSON.stringify({ type, ...options.result }).replace(/</g, '\\u003c')
  const closeScript =
    options.closeDelay === undefined
      ? ''
      : `setTimeout(() => window.close(), ${options.closeDelay});`

  return `
    <!DOCTYPE html>
    <html lang="fr">
    <head>
        <meta charset="utf-8">
        <title>${options.title}</title>
    </head>
    <body style="margin: 0; padding: 32px; background: #230a18; color: #ffeef5; font: 18px/1.5 system-ui, sans-serif">
        <script>
            if (window.opener) {
                window.opener.postMessage(${payload}, '*');
            }
            ${closeScript}
        </script>
        <p>${options.message}</p>
    </body>
    </html>
  `
}
