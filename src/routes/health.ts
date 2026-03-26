import type { FastifyInstance } from 'fastify'
import { healthResponse } from '../schemas/index.js'

export async function healthRoutes(app: FastifyInstance) {
  app.get('/health', {
    schema: {
      tags: ['Health'],
      summary: 'Verifica se a aplicação está saudável',
      response: {
        200: healthResponse,
      },
    },
  }, async () => {
    return { status: 'ok', version: '1.0.0' }
  })
}
