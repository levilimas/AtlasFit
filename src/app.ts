import Fastify from 'fastify'
import swagger from '@fastify/swagger'
import swaggerUi from '@fastify/swagger-ui'
import { healthRoutes } from './routes/health.js'
import { importRoutes } from './routes/imports.js'
import { studentRoutes } from './routes/students.js'
import { uploadRoutes } from './routes/upload.js'

export function buildApp() {
  const app = Fastify({
    logger: true,
  })

  app.register(swagger, {
    openapi: {
      info: {
        title: 'AtlasFit API',
        description: 'Microserviço de processamento de dados para rede de academias',
        version: '1.0.0',
      },
      tags: [
        { name: 'Health', description: 'Status da aplicação' },
        { name: 'Imports', description: 'Importação de dados' },
        { name: 'Students', description: 'Consulta de alunos' },
      ],
    },
  })

  app.register(swaggerUi, {
    routePrefix: '/docs',
  })

  app.register(healthRoutes)
  app.register(importRoutes)
  app.register(studentRoutes)
  app.register(uploadRoutes)

  return app
}
