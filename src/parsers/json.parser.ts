import type { ImportFileData } from '../types/import.js'

export function parseJsonFile(content: string): ImportFileData {
  const data = JSON.parse(content)

  return {
    students: data.students ?? [],
    plans: data.plans ?? [],
    subscriptions: data.subscriptions ?? [],
    payments: data.payments ?? [],
  }
}
