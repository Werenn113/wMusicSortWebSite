// Prépare l'environnement de développement (Windows, Linux, macOS).
// "node .dev/setup.mjs --check" fait les vérifications sans rien modifier.
import { constants, copyFileSync, existsSync } from 'node:fs'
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
  npmInstall,
  ok,
  run,
  startDatabases,
  startDockerHint,
  succeeds,
  waitForPostgres,
  warn,
} from './common.mjs'

const checkOnly = process.argv.includes('--check')

const INSTALL_HINTS = {
  win32: {
    node: 'winget install OpenJS.NodeJS.LTS',
    git: 'winget install Git.Git',
    docker: 'winget install Docker.DockerDesktop',
  },
  darwin: {
    node: 'brew install node',
    git: 'brew install git',
    docker: 'brew install --cask docker',
  },
  linux: {
    node: `curl -fsSL https://deb.nodesource.com/setup_${NODE_MIN}.x | sudo -E bash - && sudo apt-get install -y nodejs`,
    git: 'sudo apt-get install -y git',
    docker: 'sudo apt-get install -y docker.io docker-compose-v2 (ou https://docs.docker.com/engine/install/)',
  },
}
const hints = INSTALL_HINTS[process.platform] ?? INSTALL_HINTS.linux

function abort(message) {
  fail(message)
  process.exit(1)
}

log('Vérification des prérequis')
let ready = true

if (isNodeSupported()) {
  ok(`Node.js ${process.versions.node}`)
} else {
  fail(`Node.js >= ${NODE_MIN} requis (version actuelle : ${process.versions.node}). Installation : ${hints.node}`)
  ready = false
}

if (succeeds('git', ['--version'])) {
  ok('Git')
} else {
  fail(`Git est introuvable. Installation : ${hints.git}`)
  ready = false
}

const docker = dockerStatus()
if (docker === 'ready') ok('Docker')
else if (docker === 'stopped') warn(`Docker est installé mais ne répond pas. ${startDockerHint()}`)
else warn(`Docker (avec Compose) est introuvable. Installation : ${hints.docker}`)

if (checkOnly) {
  log('Configuration')
  if (existsSync(ENV_FILE)) {
    const missing = missingSecrets()
    if (missing.length === 0) ok('backend/.env : variables obligatoires remplies')
    else warn(`Variables vides dans backend/.env : ${missing.join(', ')}`)
  } else {
    warn('backend/.env est absent : il sera créé par npm run setup.')
  }
  log('Mode --check : rien n\'a été modifié.')
  process.exit(ready ? 0 : 1)
}
if (!ready) abort('Installez les prérequis manquants, rouvrez le terminal, puis relancez : npm run setup')

log('Installation des dépendances')
for (const [name, dir] of [['racine', ROOT], ['backend', BACKEND], ['frontend', FRONTEND]]) {
  console.log(`\n  npm install (${name})`)
  if (!npmInstall(dir)) abort(`npm install a échoué (${name}).`)
}

log('Configuration de backend/.env')
if (existsSync(ENV_FILE)) {
  ok('Fichier existant conservé')
} else {
  copyFileSync(join(BACKEND, '.env.example'), ENV_FILE, constants.COPYFILE_EXCL)
  ok('Créé à partir de backend/.env.example')
}
if (missingSecrets().includes('APP_KEY')) {
  if (!run(process.execPath, ['ace', 'generate:key'], BACKEND) || missingSecrets().includes('APP_KEY')) {
    abort('La génération de APP_KEY a échoué.')
  }
}

const todo = []
const missing = missingSecrets()
if (missing.length > 0) todo.push(`Remplissez dans backend/.env : ${missing.join(', ')}`)

log('Bases de données')
if (docker !== 'ready') {
  warn('Docker ne répond pas : bases et migrations non lancées.')
  todo.push(docker === 'stopped' ? startDockerHint() : `Installez Docker : ${hints.docker}`)
  todo.push('Relancez : npm run setup')
} else if (!startDatabases()) {
  abort('docker compose a échoué (voir le message ci-dessus).')
} else if (missing.length > 0) {
  // Le backend valide toutes ses variables au démarrage, migrations comprises.
  warn('Migrations non lancées : il manque des variables dans backend/.env.')
  todo.push('Relancez : npm run setup')
} else if (!(await waitForPostgres())) {
  abort('PostgreSQL ne répond pas. Relancez npm run setup dans un instant.')
} else if (!run(process.execPath, ['ace', 'migration:run'], BACKEND)) {
  abort('Les migrations ont échoué (voir le message ci-dessus).')
}

if (todo.length > 0) {
  log('Il reste à faire :')
  todo.forEach((step, index) => console.log(`  ${index + 1}. ${step}`))
} else {
  log('Tout est prêt ! Lancez : npm run dev, puis ouvrez http://127.0.0.1:3000')
}
