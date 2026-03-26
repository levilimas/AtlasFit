import type { FastifyInstance } from 'fastify'
import { studentListResponse, studentListQuery } from '../schemas'
import { listStudents } from '../services/student.service'

interface StudentQuery {
  limit?: number
  cursor?: string
}

export async function studentRoutes(app: FastifyInstance) {
  app.get<{ Querystring: StudentQuery }>('/students', {
    schema: {
      tags: ['Students'],
      summary: 'Lista alunos com paginação por cursor',
      description: 'Retorna uma lista paginada de alunos. Use o campo `cursor` da resposta para buscar a próxima página.',
      querystring: studentListQuery,
      response: {
        200: studentListResponse,
      },
    },
  }, async (request) => {
    const limit = request.query.limit ?? 20
    const cursor = request.query.cursor

    return listStudents({ limit, cursor })
  })
}
