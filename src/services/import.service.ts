import { createHash } from 'node:crypto'
import { writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { prisma } from '../lib/prisma.js'
import { getQueue, QUEUE_NAMES } from '../lib/queue.js'

const UPLOADS_DIR = join(process.cwd(), 'uploads')

export async function createImport(filename: string, content: Buffer) {
  const db = prisma()
  const fileHash = createHash('sha256').update(content).digest('hex')

  const existing = await db.import.findUnique({
    where: { fileHash },
  })

  if (existing) {
    return { importId: existing.id, alreadyExists: true }
  }

  await mkdir(UPLOADS_DIR, { recursive: true })
  const filePath = join(UPLOADS_DIR, `${fileHash}-${filename}`)
  await writeFile(filePath, content)

  const importRecord = await db.import.create({
    data: {
      filename,
      fileHash,
      status: 'pending',
    },
  })

  const queue = getQueue()
  await queue.send(QUEUE_NAMES.IMPORT_FILE, {
    importId: importRecord.id,
    filePath,
    filename,
  })

  return { importId: importRecord.id, alreadyExists: false }
}

export async function getImportById(id: string) {
  return prisma().import.findUnique({ where: { id } })
}
