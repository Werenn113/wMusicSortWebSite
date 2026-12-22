// Lance PostgreSQL + Redis (Docker), puis le backend et le frontend ensemble.
// "node .dev/dev.mjs --check" fait les vérifications sans rien démarrer.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import {
  BACKEND,
  ENV_FILE,
  FRONTEND,
  NODE_MIN,
  ROOT,
  dockerStatus,
  fail,
  isNodeSupported,
  log,
  missingSecrets,
  ok,
  startDatabases,
  startDockerHint,
  warn,
} from './common.mjs'

const checkOnly = process.argv.includes('--check')

log('Vérifications')
let ready = true

if (isNodeSupported()) {
  ok(`Node.js ${process.versions.node}`)
} else {
  fail(`Node.js >= ${NODE_MIN} requis (version actuelle : ${process.versions.node}).`)
  ready = false
}

if (existsSync(ENV_FILE)) {
  const missing = missingSecrets()
  if (missing.length === 0) ok('backend/.env')
  else warn(`Variables vides dans backend/.env, le backend ne démarrera pas : ${missing.join(', ')}`)
} else {
  fail('backend/.env est absent. Lancez : npm run setup')
  ready = false
}

if ([ROOT, BACKEND, FRONTEND].every((dir) => existsSync(join(dir, 'node_modules')))) {
  ok('Dépendances npm')
} else {
  fail('Dépendances manquantes. Lancez : npm run setup')
  ready = false
}

const docker = dockerStatus()
if (docker === 'ready') {
  ok('Docker')
} else {
  if (docker === 'stopped') warn(`Docker ne répond pas. ${startDockerHint()}`)
  else warn('Docker (avec Compose) est introuvable.')
  warn('Sans Docker, PostgreSQL (5432) et Redis (6379) doivent déjà tourner sur cette machine.')
}

if (checkOnly) {
  log('Mode --check : rien n\'a été démarré.')
  process.exit(ready ? 0 : 1)
}
if (!ready) process.exit(1)

if (docker === 'ready') {
  log('Démarrage de PostgreSQL et Redis')
  if (!startDatabases()) {
    fail('docker compose a échoué (voir le message ci-dessus).')
    process.exit(1)
  }
}

log('Démarrage du backend et du frontend : http://127.0.0.1:3000 (Ctrl+C pour arrêter)')
// Une seule chaîne + shell : npx est un fichier .cmd sous Windows.
const child = spawn(
  'npx concurrently -n backend,frontend -c blue,green "npm run dev:backend" "npm run dev:frontend"',
  { cwd: ROOT, stdio: 'inherit', shell: true }
)
// Le terminal transmet Ctrl+C aux enfants : on attend qu'ils s'arrêtent proprement.
process.on('SIGINT', () => {})
process.on('SIGTERM', () => child.kill('SIGTERM'))
child.on('exit', (code) => process.exit(code ?? 1))
