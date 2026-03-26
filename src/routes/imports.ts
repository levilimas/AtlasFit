import type { FastifyInstance } from 'fastify'
import multipart from '@fastify/multipart'
import { importCreatedResponse, importResponse, importParams, errorResponse } from '../schemas/index.js'
import { createImport, getImportById } from '../services/import.service.js'

export async function importRoutes(app: FastifyInstance) {
  app.register(multipart, {
    limits: { fileSize: 50 * 1024 * 1024 },
  })

  app.post('/imports', {
    schema: {
      tags: ['Imports'],
      summary: 'Importa arquivo JSON ou CSV com dados de alunos, planos, assinaturas e pagamentos',
      description: 'O arquivo é recebido via multipart/form-data. O processamento ocorre de forma assíncrona.',
      consumes: ['multipart/form-data'],
      body: {
        type: 'object',
        required: ['file'],
        properties: {
          file: {
            type: 'string',
            format: 'binary',
            description: 'Arquivo .json ou .csv com dados de importação',
          },
        },
      },
      response: {
        202: importCreatedResponse,
        400: errorResponse,
        409: {
          type: 'object',
          properties: {
            message: { type: 'string', example: 'Arquivo já importado anteriormente' },
            importId: { type: 'string', format: 'uuid' },
          },
        },
      },
    },
    preValidation: async (request) => {
      if (request.isMultipart()) {
        (request as any).body = { file: 'multipart-stream' }
      }
    },
  }, async (request, reply) => {
    const file = await request.file()

    if (!file) {
      request.log.warn('Upload sem arquivo anexado')
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Nenhum arquivo enviado. Envie um arquivo .json ou .csv no campo "file".',
      })
    }

    const extension = file.filename.split('.').pop()?.toLowerCase()
    if (extension !== 'json' && extension !== 'csv') {
      request.log.warn({ filename: file.filename, extension }, 'Extensão de arquivo não suportada')
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: `Formato .${extension} não suportado. Use .json ou .csv.`,
      })
    }

    const content = await file.toBuffer()
    request.log.info({ filename: file.filename, size: content.length }, 'Arquivo recebido para importação')

    const result = await createImport(file.filename, content)

    if (result.alreadyExists) {
      request.log.info({ importId: result.importId }, 'Arquivo já importado anteriormente (idempotência)')
      return reply.status(409).send({
        message: 'Arquivo já importado anteriormente',
        importId: result.importId,
      })
    }

    request.log.info({ importId: result.importId }, 'Importação criada e enfileirada')
    return reply.status(202).send({
      importId: result.importId,
    })
  })

  app.get<{ Params: { id: string } }>('/imports/:id', {
    schema: {
      tags: ['Imports'],
      summary: 'Consulta o status de uma importação',
      description: 'Retorna informações detalhadas sobre a importação, incluindo métricas e contadores.',
      params: importParams,
      response: {
        200: importResponse,
        404: errorResponse,
      },
    },
  }, async (request, reply) => {
    const importRecord = await getImportById(request.params.id)

    if (!importRecord) {
      return reply.status(404).send({
        statusCode: 404,
        error: 'Not Found',
        message: `Importação ${request.params.id} não encontrada`,
      })
    }

    return importRecord
  })
}
