// https://nuxt.com/docs/api/configuration/nuxt-config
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
    '/api/**': {  // remplace /api par ça :
      proxy: {
        to: 'http://127.0.0.1:3333/**',
        cookieDomainRewrite: '',
        cookiePathRewrite: '/'
      }
    }
  },

  nitro: {
    devProxy: {
      '/api': {
        target: 'http://127.0.0.1:3333',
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