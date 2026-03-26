import { describe, it, expect } from 'vitest'

interface StudentRecord {
  name: string
  email: string
  cpf?: string
}

function simulateUpsert(
  store: Map<string, StudentRecord>,
  student: StudentRecord,
): { action: 'created' | 'updated'; record: StudentRecord } {
  const existing = store.get(student.email)

  if (existing) {
    const updated = { ...existing, name: student.name, cpf: student.cpf }
    store.set(student.email, updated)
    return { action: 'updated', record: updated }
  }

  store.set(student.email, student)
  return { action: 'created', record: student }
}

describe('Upsert de registros', () => {
  it('deve criar registro quando email não existe', () => {
    const store = new Map<string, StudentRecord>()
    const student = { name: 'João Silva', email: 'joao@email.com', cpf: '12345678909' }

    const result = simulateUpsert(store, student)

    expect(result.action).toBe('created')
    expect(store.size).toBe(1)
    expect(store.get('joao@email.com')).toEqual(student)
  })

  it('deve atualizar registro quando email já existe (não duplicar)', () => {
    const store = new Map<string, StudentRecord>()
    const original = { name: 'João Silva', email: 'joao@email.com', cpf: '12345678909' }
    const updated = { name: 'João S. Silva', email: 'joao@email.com', cpf: '12345678909' }

    simulateUpsert(store, original)
    const result = simulateUpsert(store, updated)

    expect(result.action).toBe('updated')
    expect(store.size).toBe(1)
    expect(store.get('joao@email.com')!.name).toBe('João S. Silva')
  })

  it('não deve duplicar registro ao importar mesmo email duas vezes', () => {
    const store = new Map<string, StudentRecord>()
    const student = { name: 'Maria Santos', email: 'maria@email.com' }

    simulateUpsert(store, student)
    simulateUpsert(store, student)
    simulateUpsert(store, student)

    expect(store.size).toBe(1)
  })

  it('deve manter registros distintos para emails diferentes', () => {
    const store = new Map<string, StudentRecord>()

    simulateUpsert(store, { name: 'João', email: 'joao@email.com' })
    simulateUpsert(store, { name: 'Maria', email: 'maria@email.com' })
    simulateUpsert(store, { name: 'Pedro', email: 'pedro@email.com' })

    expect(store.size).toBe(3)
  })

  it('deve atualizar apenas os campos alterados, mantendo a chave', () => {
    const store = new Map<string, StudentRecord>()

    simulateUpsert(store, { name: 'João Silva', email: 'joao@email.com', cpf: '12345678909' })
    simulateUpsert(store, { name: 'João Silva Atualizado', email: 'joao@email.com', cpf: '98765432100' })

    const record = store.get('joao@email.com')!
    expect(record.name).toBe('João Silva Atualizado')
    expect(record.cpf).toBe('98765432100')
    expect(record.email).toBe('joao@email.com')
  })
})

describe('Validação de soma de pagamentos', () => {
  interface Payment { amount: number }

  function validatePaymentSum(
    existingPayments: Payment[],
    newAmount: number,
    planPrice: number,
  ): { valid: boolean; currentTotal: number; newTotal: number } {
    const currentTotal = existingPayments.reduce((sum, p) => sum + p.amount, 0)
    const newTotal = currentTotal + newAmount
    return { valid: newTotal <= planPrice, currentTotal, newTotal }
  }

  it('deve permitir pagamento quando soma não excede preço do plano', () => {
    const existing = [{ amount: 50 }]
    const result = validatePaymentSum(existing, 49.90, 99.90)

    expect(result.valid).toBe(true)
    expect(result.newTotal).toBe(99.90)
  })

  it('deve permitir pagamento exato do valor total', () => {
    const result = validatePaymentSum([], 99.90, 99.90)

    expect(result.valid).toBe(true)
  })

  it('deve rejeitar pagamento que ultrapassa o preço do plano', () => {
    const existing = [{ amount: 99.90 }]
    const result = validatePaymentSum(existing, 10, 99.90)

    expect(result.valid).toBe(false)
    expect(result.newTotal).toBe(109.90)
  })

  it('deve acumular múltiplos pagamentos parciais corretamente', () => {
    const existing = [{ amount: 33.30 }, { amount: 33.30 }]
    const result = validatePaymentSum(existing, 33.30, 99.90)

    expect(result.valid).toBe(true)
    expect(result.newTotal).toBeCloseTo(99.90)
  })

  it('deve rejeitar quando já atingiu o valor total', () => {
    const existing = [{ amount: 99.90 }]
    const result = validatePaymentSum(existing, 0.01, 99.90)

    expect(result.valid).toBe(false)
  })
})
