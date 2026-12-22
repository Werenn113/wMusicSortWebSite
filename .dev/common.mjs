// Fonctions partagées par setup.mjs et dev.mjs (Windows, Linux, macOS).
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
export const BACKEND = join(ROOT, 'backend')
export const FRONTEND = join(ROOT, 'frontend')
export const ENV_FILE = join(BACKEND, '.env')
export const NODE_MIN = 24

const REQUIRED_SECRETS = ['APP_KEY', 'SPOTIFY_CLIENT_ID', 'SPOTIFY_CLIENT_SECRET', 'GEMINI_API_KEY']
const COMPOSE_ARGS = [
  'compose',
  '--env-file',
  './backend/.env',
  '-f',
  './.dev/docker-compose.dev.yml',
]

export const log = (message) => console.log(`\n\x1b[1;36m> ${message}\x1b[0m`)
export const ok = (message) => console.log(`  \x1b[32m[ok]\x1b[0m ${message}`)
export const warn = (message) => console.warn(`  \x1b[1;33m[attention]\x1b[0m ${message}`)
export const fail = (message) => console.error(`  \x1b[1;31m[erreur]\x1b[0m ${message}`)

/** Vrai si la commande existe et se termine sans erreur (sortie masquée). */
export function succeeds(command, args) {
  return spawnSync(command, args, { cwd: ROOT, stdio: 'ignore', timeout: 20_000 }).status === 0
}

/** Lance une commande en affichant sa sortie ; renvoie vrai si elle réussit. */
export function run(command, args, cwd = ROOT) {
  return spawnSync(command, args, { cwd, stdio: 'inherit' }).status === 0
}

/** npm est un fichier .cmd sous Windows : il faut passer par le shell. */
export function npmInstall(cwd) {
  return spawnSync('npm install', { cwd, stdio: 'inherit', shell: true }).status === 0
}

export function isNodeSupported() {
  return Number(process.versions.node.split('.')[0]) >= NODE_MIN
}

/** @returns {'missing' | 'no-compose' | 'stopped' | 'ready'} */
export function dockerStatus() {
  if (!succeeds('docker', ['--version'])) return 'missing'
  if (!succeeds('docker', ['compose', 'version'])) return 'no-compose'
  // "docker version" interroge le démon et échoue s'il ne répond pas.
  if (!succeeds('docker', ['version', '--format', '{{.Server.Version}}'])) return 'stopped'
  return 'ready'
}

export function startDockerHint() {
  return process.platform === 'linux'
    ? 'Démarrez Docker : sudo systemctl start docker (et vérifiez que vous êtes dans le groupe docker).'
    : 'Démarrez Docker Desktop et attendez qu\'il soit prêt.'
}

export function startDatabases() {
  return run('docker', [...COMPOSE_ARGS, 'up', '-d'])
}

/** Attend que Postgres accepte les connexions TCP (premier démarrage plus long). */
export async function waitForPostgres(timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (succeeds('docker', [...COMPOSE_ARGS, 'exec', '-T', 'db', 'pg_isready', '-h', '127.0.0.1'])) {
      return true
    }
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  return false
}

/** Noms (jamais les valeurs) des variables obligatoires absentes ou vides. */
export function missingSecrets() {
  const content = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, 'utf8') : ''
  return REQUIRED_SECRETS.filter((name) => {
    const value = content.match(new RegExp(`^[ \\t]*${name}[ \\t]*=(.*)$`, 'm'))?.[1].trim() ?? ''
    return value === '' || value === '""' || value === "''" || value.startsWith('#')
  })
}
