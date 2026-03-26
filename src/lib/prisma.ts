import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client'

let client: PrismaClient | null = null

export function prisma(): PrismaClient {
  if (!client) {
    const adapter = new PrismaPg({
      connectionString: process.env.DATABASE_URL || 'postgresql://atlasfit:atlasfit@localhost:5432/atlasfit',
    })
    client = new PrismaClient({ adapter })
  }
  return client
}
