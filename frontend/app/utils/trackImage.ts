/**
 * Donne l'image d'un morceau, si le service musical permet de la retrouver.
 *
 * L'id d'un morceau YouTube Music est celui de sa vidéo, dont la miniature a une
 * adresse fixe. Le backend ne renvoie pas d'image pour les morceaux Spotify.
 *
 * @param provider - Service musical du morceau
 * @param trackId - L'ID du morceau
 * @returns URL de l'image, ou undefined
 */
export function getTrackImage(provider: MusicProvider, trackId: string): string | undefined {
    if (provider !== 'youtube') return undefined

    return `https://i.ytimg.com/vi/${encodeURIComponent(trackId)}/mqdefault.jpg`
}
