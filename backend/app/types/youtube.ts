/**
 * Page de résultats de l'API YouTube
 * @interface YoutubePage
 * @exports
 */
export interface YoutubePage<T> {
  nextPageToken?: string
  pageInfo?: { totalResults: number }
  items?: T[]
}

/**
 * Playlist renvoyée par l'API YouTube (parts "snippet" et "contentDetails")
 * @interface YoutubePlaylist
 * @exports
 */
export interface YoutubePlaylist {
  id: string
  snippet: {
    title: string
    channelId: string
    channelTitle: string
    thumbnails?: Record<string, { url: string }>
  }
  contentDetails: { itemCount: number }
}

/**
 * Vidéo d'une playlist renvoyée par l'API YouTube (part "snippet")
 * @interface YoutubePlaylistItem
 * @exports
 */
export interface YoutubePlaylistItem {
  snippet: {
    title: string
    resourceId: { videoId: string }
    thumbnails?: Record<string, { url: string }>
    videoOwnerChannelTitle?: string // absent si la vidéo est supprimée ou privée
  }
}

/**
 * Réponse de Google lors du rafraîchissement d'un token OAuth
 * @interface GoogleRefreshResponse
 * @exports
 */
export interface GoogleRefreshResponse {
  access_token: string
  expires_in: number
}

/**
 * Corps d'une réponse d'erreur de l'API YouTube
 * @interface YoutubeErrorBody
 * @exports
 */
export interface YoutubeErrorBody {
  error?: {
    errors?: { reason?: string }[]
    details?: { reason?: string }[]
  }
}
