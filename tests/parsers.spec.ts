import { describe, it, expect } from 'vitest'
import { parseJsonFile } from '../src/parsers/json.parser'
import { parseCsvFile } from '../src/parsers/csv.parser'
import { parseFile } from '../src/parsers/index'

describe('JSON Parser', () => {
  it('deve parsear arquivo JSON com todas as entidades', () => {
    const json = JSON.stringify({
      students: [{ name: 'João', email: 'joao@email.com', cpf: '12345678909' }],
      plans: [{ code: 'MENSAL', name: 'Plano Mensal', price: 99.9 }],
      subscriptions: [{ studentEmail: 'joao@email.com', planCode: 'MENSAL', startDate: '2025-01-01' }],
      payments: [{ studentEmail: 'joao@email.com', planCode: 'MENSAL', startDate: '2025-01-01', amount: 99.9, paidAt: '2025-01-05' }],
    })

    const result = parseJsonFile(json)

    expect(result.students).toHaveLength(1)
    expect(result.students![0].name).toBe('João')
    expect(result.students![0].email).toBe('joao@email.com')
    expect(result.plans).toHaveLength(1)
    expect(result.plans![0].code).toBe('MENSAL')
    expect(result.subscriptions).toHaveLength(1)
    expect(result.payments).toHaveLength(1)
    expect(result.payments![0].amount).toBe(99.9)
  })

  it('deve retornar arrays vazios quando entidades estão ausentes', () => {
    const json = JSON.stringify({ students: [{ name: 'Ana', email: 'ana@email.com' }] })

    const result = parseJsonFile(json)

    expect(result.students).toHaveLength(1)
    expect(result.plans).toEqual([])
    expect(result.subscriptions).toEqual([])
    expect(result.payments).toEqual([])
  })

  it('deve lançar erro para JSON inválido', () => {
    expect(() => parseJsonFile('{ invalid json')).toThrow()
  })
})

describe('CSV Parser', () => {
  it('deve parsear CSV com coluna _type corretamente', () => {
    const csv = [
      '_type,name,email,cpf,code,price,studentEmail,planCode,startDate,amount,paidAt',
      'student,João Silva,joao@email.com,12345678909,,,,,,',
      'plan,Plano Mensal,,,MENSAL,99.90,,,,',
      'subscription,,,,,,joao@email.com,MENSAL,2025-01-01,,',
      'payment,,,,,,joao@email.com,MENSAL,2025-01-01,99.90,2025-01-05',
    ].join('\n')

    const result = parseCsvFile(csv)

    expect(result.students).toHaveLength(1)
    expect(result.students![0].name).toBe('João Silva')
    expect(result.plans).toHaveLength(1)
    expect(result.plans![0].code).toBe('MENSAL')
    expect(result.plans![0].name).toBe('Plano Mensal')
    expect(result.plans![0].price).toBe(99.9)
    expect(result.subscriptions).toHaveLength(1)
    expect(result.payments).toHaveLength(1)
    expect(result.payments![0].amount).toBe(99.9)
  })

  it('deve ignorar linhas com _type desconhecido', () => {
    const csv = [
      '_type,name,email',
      'student,João,joao@email.com',
      'unknown,Teste,teste@email.com',
    ].join('\n')

    const result = parseCsvFile(csv)

    expect(result.students).toHaveLength(1)
    expect(result.plans).toEqual([])
  })
})

describe('parseFile (factory)', () => {
  it('deve selecionar parser JSON pela extensão', () => {
    const json = JSON.stringify({ students: [{ name: 'Test', email: 'test@email.com' }] })

    const result = parseFile('dados.json', json)

    expect(result.students).toHaveLength(1)
  })

  it('deve selecionar parser CSV pela extensão', () => {
    const csv = '_type,name,email\nstudent,Test,test@email.com'

    const result = parseFile('dados.csv', csv)

    expect(result.students).toHaveLength(1)
  })

  it('deve lançar erro para extensão não suportada', () => {
    expect(() => parseFile('dados.xml', '<data/>')).toThrow('Formato não suportado')
  })
})
