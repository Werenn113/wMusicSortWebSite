/*
|--------------------------------------------------------------------------
| Tâches quotidiennes
|--------------------------------------------------------------------------
|
| Lancées avec le serveur HTTP, une fois au démarrage puis toutes les 24 heures.
|
*/

import app from '@adonisjs/core/services/app'
import logger from '@adonisjs/core/services/logger'
import { applyDataRetention } from '#services/data_retention_service'

const ONE_DAY_MS = 24 * 60 * 60 * 1000

async function runDailyTasks() {
  try {
    await applyDataRetention()
  } catch (error) {
    // Un échec ne doit pas arrêter le site : la tâche repart le lendemain
    logger.error({ err: error }, 'Le nettoyage des données a échoué')
  }
}

app.ready(() => {
  runDailyTasks()
  const timer = setInterval(runDailyTasks, ONE_DAY_MS)
  app.terminating(() => clearInterval(timer))
})
