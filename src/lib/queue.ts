import { PgBoss } from 'pg-boss'

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://atlasfit:atlasfit@localhost:5432/atlasfit'

export const QUEUE_NAMES = {
  IMPORT_FILE: 'import-file',
} as const

let boss: PgBoss | null = null

export function getQueue(): PgBoss {
  if (!boss) {
    boss = new PgBoss(DATABASE_URL)
  }
  return boss
}
