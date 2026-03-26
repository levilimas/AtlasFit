export interface StudentInput {
  name: string
  email: string
  cpf?: string
}

export interface PlanInput {
  code: string
  name: string
  price: number
}

export interface SubscriptionInput {
  studentEmail: string
  planCode: string
  startDate: string
}

export interface PaymentInput {
  studentEmail: string
  planCode: string
  startDate: string
  amount: number
  paidAt: string
}

export interface ImportFileData {
  students?: StudentInput[]
  plans?: PlanInput[]
  subscriptions?: SubscriptionInput[]
  payments?: PaymentInput[]
}

export interface ProcessingResult {
  totalRecords: number
  processedRecords: number
  errorCount: number
  errorDetails: string[]
}
