import type { ImportFileData } from '../types/import.js'
import { parseJsonFile } from './json.parser.js'
import { parseCsvFile } from './csv.parser.js'

export function parseFile(filename: string, content: string): ImportFileData {
  const extension = filename.split('.').pop()?.toLowerCase()

  switch (extension) {
    case 'json':
      return parseJsonFile(content)
    case 'csv':
      return parseCsvFile(content)
    default:
      throw new Error(`Formato não suportado: .${extension}. Use .json ou .csv`)
  }
}

export { parseJsonFile } from './json.parser.js'
export { parseCsvFile } from './csv.parser.js'
