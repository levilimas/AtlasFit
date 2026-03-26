export const healthResponse = {
  type: 'object',
  properties: {
    status: { type: 'string', example: 'ok' },
    version: { type: 'string', example: '1.0.0' },
  },
} as const

export const errorResponse = {
  type: 'object',
  properties: {
    statusCode: { type: 'integer', example: 400 },
    error: { type: 'string', example: 'Bad Request' },
    message: { type: 'string', example: 'Descrição do erro' },
  },
} as const
