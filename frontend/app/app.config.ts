/**
 * Configuration de l'application Nuxt.
 * 
 * Définit les paramètres globaux de l'interface utilisateur Nuxt UI.
 * Les couleurs berry et plum sont définies dans assets/css/main.css.
 */
export default defineAppConfig({
  ui: {
    colors: {
      primary: 'berry',
      neutral: 'plum'
    },
    input: {
      slots: {
        base: 'min-h-12 rounded-xl bg-page! ring-2'
      },
      defaultVariants: {
        size: 'xl'
      }
    },
    formField: {
      slots: {
        label: 'font-semibold'
      }
    },
    toast: {
      slots: {
        root: 'rounded-2xl ring-2 ring-ink shadow-none'
      }
    },
    dropdownMenu: {
      slots: {
        content: 'min-w-48 rounded-2xl ring-2 ring-ink shadow-none',
        item: 'min-h-11 items-center px-3 font-semibold cursor-pointer'
      }
    }
  }
})
