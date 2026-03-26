const CPF_REGEX = /^\d{11}$/

export function isValidCpf(cpf: string): boolean {
  return CPF_REGEX.test(cpf)
}
