export const studentResponse = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    name: { type: 'string', example: 'João Silva' },
    email: { type: 'string', format: 'email', example: 'joao@email.com' },
    cpf: { type: 'string', nullable: true, example: '12345678909' },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
} as const

export const studentListResponse = {
  type: 'object',
  properties: {
    data: {
      type: 'array',
      items: studentResponse,
    },
    cursor: {
      type: 'string',
      nullable: true,
      description: 'Cursor para a próxima página. Null se não houver mais resultados.',
      example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    },
  },
} as const

export const studentListQuery = {
  type: 'object',
  properties: {
    limit: {
      type: 'integer',
      minimum: 1,
      maximum: 100,
      default: 20,
      description: 'Quantidade de registros por página',
    },
    cursor: {
      type: 'string',
      description: 'ID do último registro da página anterior',
    },
  },
} as const
