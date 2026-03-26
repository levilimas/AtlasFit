import { describe, it, expect } from 'vitest'
import { isValidCpf } from '../src/validators/cpf'

describe('Validação de CPF', () => {
  it('deve aceitar CPF com 11 dígitos', () => {
    expect(isValidCpf('12345678909')).toBe(true)
  })

  it('deve aceitar CPF que começa com zero', () => {
    expect(isValidCpf('01234567890')).toBe(true)
  })

  it('deve rejeitar CPF com menos de 11 dígitos', () => {
    expect(isValidCpf('1234567890')).toBe(false)
  })

  it('deve rejeitar CPF com mais de 11 dígitos', () => {
    expect(isValidCpf('123456789012')).toBe(false)
  })

  it('deve rejeitar CPF com letras', () => {
    expect(isValidCpf('1234567890a')).toBe(false)
  })

  it('deve rejeitar CPF com pontuação', () => {
    expect(isValidCpf('123.456.789-09')).toBe(false)
  })

  it('deve rejeitar CPF vazio', () => {
    expect(isValidCpf('')).toBe(false)
  })
})
