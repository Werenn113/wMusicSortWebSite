/**
 * Écrit un nombre de titres, accordé en français (0 titre, 1 titre, 2 titres).
 *
 * @param count - Nombre de titres
 * @returns Texte à afficher
 */
export function formatTrackCount(count: number): string {
    return `${count.toLocaleString('fr-FR')} ${count > 1 ? 'titres' : 'titre'}`
}
