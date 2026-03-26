export const importResponse = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    filename: { type: 'string', example: 'alunos-filial-sp.json' },
    status: {
      type: 'string',
      enum: ['pending', 'processing', 'completed', 'failed'],
      example: 'completed',
    },
    totalRecords: { type: 'integer', example: 150 },
    processedRecords: { type: 'integer', example: 148 },
    errorCount: { type: 'integer', example: 2 },
    errorDetails: {
      type: 'string',
      nullable: true,
      example: 'Linha 42: CPF inválido',
    },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
} as const

export const importCreatedResponse = {
  type: 'object',
  properties: {
    importId: {
      type: 'string',
      format: 'uuid',
      description: 'ID da importação criada. Use GET /imports/:id para acompanhar o status.',
    },
  },
} as const

export const importParams = {
  type: 'object',
  required: ['id'],
  properties: {
    id: {
      type: 'string',
      format: 'uuid',
      description: 'ID da importação',
    },
  },
} as const
