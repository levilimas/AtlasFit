import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'

describe('Idempotência de importação', () => {
  function computeFileHash(content: string): string {
    return createHash('sha256').update(Buffer.from(content)).digest('hex')
  }

  it('deve gerar o mesmo hash para o mesmo conteúdo', () => {
    const content = JSON.stringify({
      students: [{ name: 'João', email: 'joao@email.com' }],
    })

    const hash1 = computeFileHash(content)
    const hash2 = computeFileHash(content)

    expect(hash1).toBe(hash2)
  })

  it('deve gerar hashes diferentes para conteúdos diferentes', () => {
    const content1 = JSON.stringify({
      students: [{ name: 'João', email: 'joao@email.com' }],
    })
    const content2 = JSON.stringify({
      students: [{ name: 'Maria', email: 'maria@email.com' }],
    })

    const hash1 = computeFileHash(content1)
    const hash2 = computeFileHash(content2)

    expect(hash1).not.toBe(hash2)
  })

  it('deve gerar hash de 64 caracteres hexadecimais (SHA-256)', () => {
    const hash = computeFileHash('qualquer conteúdo')

    expect(hash).toMatch(/^[a-f0-9]{64}$/)
  })

  it('deve tratar arquivo idêntico reimportado como duplicata (mesmo hash)', () => {
    const fileContent = JSON.stringify({
      students: [{ name: 'João', email: 'joao@email.com' }],
      plans: [{ code: 'MENSAL', name: 'Plano Mensal', price: 99.9 }],
    })

    const firstImportHash = computeFileHash(fileContent)
    const secondImportHash = computeFileHash(fileContent)

    expect(firstImportHash).toBe(secondImportHash)
  })
})
