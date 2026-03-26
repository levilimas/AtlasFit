import { parse } from 'csv-parse/sync'
import type {
  ImportFileData,
  StudentInput,
  PlanInput,
  SubscriptionInput,
  PaymentInput,
} from '../types/import.js'

interface CsvRow {
  _type: string
  [key: string]: string
}

export function parseCsvFile(content: string): ImportFileData {
  const records = parse(content, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
  }) as CsvRow[]

  const students: StudentInput[] = []
  const plans: PlanInput[] = []
  const subscriptions: SubscriptionInput[] = []
  const payments: PaymentInput[] = []

  for (const row of records) {
    switch (row._type) {
      case 'student':
        students.push({
          name: row.name,
          email: row.email,
          cpf: row.cpf || undefined,
        })
        break

      case 'plan':
        plans.push({
          code: row.code,
          name: row.name,
          price: Number(row.price),
        })
        break

      case 'subscription':
        subscriptions.push({
          studentEmail: row.studentEmail,
          planCode: row.planCode,
          startDate: row.startDate,
        })
        break

      case 'payment':
        payments.push({
          studentEmail: row.studentEmail,
          planCode: row.planCode,
          startDate: row.startDate,
          amount: Number(row.amount),
          paidAt: row.paidAt,
        })
        break
    }
  }

  return { students, plans, subscriptions, payments }
}
