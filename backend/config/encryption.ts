import env from '#start/env'
import { defineConfig, drivers } from '@adonisjs/core/encryption'

/**
 * Configuration du chiffrement (AdonisJS 7)
 * Le driver "legacy" garde le format de chiffrement d'AdonisJS 6,
 * pour que les cookies et sessions existants restent lisibles.
 */
const encryptionConfig = defineConfig({
  default: 'legacy',
  list: {
    legacy: drivers.legacy({
      keys: [env.get('APP_KEY')],
    }),
  },
})

export default encryptionConfig
