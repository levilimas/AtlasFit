import { describe, it, expect } from 'vitest'
import { buildApp } from '../src/app'

describe('GET /health', () => {
  it('deve retornar status ok e versão', async () => {
    const app = buildApp()

    const response = await app.inject({
      method: 'GET',
      url: '/health',
    })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({
      status: 'ok',
      version: '1.0.0',
    })
  })
})
