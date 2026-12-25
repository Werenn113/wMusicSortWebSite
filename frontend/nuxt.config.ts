// https://nuxt.com/docs/api/configuration/nuxt-config

/** Adresse du backend vue par le serveur Nuxt, fixée au moment du build */
const backendUrl = process.env.BACKEND_URL || 'http://127.0.0.1:3333'

export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@pinia/nuxt',
  ],

  icon: {
    provider: 'iconify',
    collections: ['mdi', 'lucide']
  },

  devtools: {
    enabled: true
  },

  app: {
    head: {
      htmlAttrs: { lang: 'fr' },
      titleTemplate: '%s · wMusicSort',
      meta: [
        { name: 'description', content: 'Crée tes catégories, choisis une playlist, et l\'IA range chaque titre dans la bonne catégorie.' }
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }
      ]
    }
  },

  // Affichés dans la page de confidentialité, et fixés au moment du build
  runtimeConfig: {
    public: {
      contactEmail: process.env.CONTACT_EMAIL || '',
      hostingProvider: process.env.HOSTING_PROVIDER || ''
    }
  },

  css: ['~/assets/css/main.css'],

  // Thème choisi dans l'en-tête, gardé dans le navigateur. Sombre à la première visite.
  colorMode: {
    preference: 'dark',
    fallback: 'dark',
    storageKey: 'wmusicsort-theme'
  },

  fonts: {
    families: [
      { name: 'Bagel Fat One', provider: 'google', weights: [400], subsets: ['latin', 'latin-ext'] },
      { name: 'Onest', provider: 'google', weights: ['400 800'], subsets: ['latin', 'latin-ext', 'cyrillic'] }
    ]
  },

  routeRules: {
    '/': { prerender: true },
    // En ligne, Caddy envoie déjà /api au backend : ce relais sert au rendu côté serveur
    '/api/**': {
      proxy: {
        to: `${backendUrl}/**`,
        cookieDomainRewrite: '',
        cookiePathRewrite: '/'
      }
    }
  },

  nitro: {
    devProxy: {
      '/api': {
        target: backendUrl,
        changeOrigin: false,
        cookieDomainRewrite: '',
        prependPath: false
      }
    }
  },

  compatibilityDate: '2025-01-15',

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs'
      }
    }
  },

  imports: {
    dirs: ['composables/**']
  },
})
