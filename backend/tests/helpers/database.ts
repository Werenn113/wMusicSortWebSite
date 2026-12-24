import env from '#start/env'
import redis from '@adonisjs/redis/services/main'
import db from '@adonisjs/lucid/services/db'
import pg from 'pg'

/**
 * Crée la base de test si elle n'existe pas
 * Refuse toute autre base, car les tests effacent ce qu'elle contient
 */
export async function createTestDatabase() {
  const database = env.get('DB_DATABASE')
  if (!/^\w+_test$/.test(database)) {
    throw new Error(`Tests refusés : la base "${database}" ne finit pas par _test`)
  }

  const client = new pg.Client({
    host: env.get('DB_HOST'),
    port: env.get('DB_PORT'),
    user: env.get('DB_USER'),
    password: env.get('DB_PASSWORD'),
    database: 'postgres',
  })
  await client.connect()
  try {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [
      database,
    ])
    if (!rowCount) await client.query(`CREATE DATABASE ${database}`)
  } finally {
    await client.end()
  }
}

/** Vide la base de test, et la base Redis réservée aux tests (numéro 1, voir config/redis.ts) */
export async function resetData() {
  await db.rawQuery('TRUNCATE users, connected_accounts, tracks, track_genres RESTART IDENTITY')
  await redis.flushdb()
}
