import { readFile } from 'node:fs/promises'
import type { FastifyBaseLogger } from 'fastify'
import { prisma } from '../lib/prisma.js'
import { getQueue, QUEUE_NAMES } from '../lib/queue.js'
import { parseFile } from '../parsers/index.js'
import { isValidCpf } from '../validators/cpf.js'
import type { ImportFileData, ProcessingResult } from '../types/import.js'

interface ImportJob {
  importId: string
  filePath: string
  filename: string
}

export async function startWorker(logger: FastifyBaseLogger) {
  const queue = getQueue()

  logger.info('Conectando pg-boss ao PostgreSQL...')
  await queue.start()
  logger.info('pg-boss conectado. Criando fila de importações...')
  await queue.createQueue(QUEUE_NAMES.IMPORT_FILE)

  await queue.work<ImportJob>(
    QUEUE_NAMES.IMPORT_FILE,
    { batchSize: 1 },
    async (jobs) => {
      const [job] = jobs
      const db = prisma()
      const { importId, filePath, filename } = job.data
      logger.info({ importId, filename }, 'Processando importação')

      await db.import.update({
        where: { id: importId },
        data: { status: 'processing' },
      })

      try {
        const content = await readFile(filePath, 'utf-8')
        const data = parseFile(filename, content)
        const result = await processImportData(data)

        await db.import.update({
          where: { id: importId },
          data: {
            status: 'completed',
            totalRecords: result.totalRecords,
            processedRecords: result.processedRecords,
            errorCount: result.errorCount,
            errorDetails: result.errorDetails.length > 0
              ? result.errorDetails.join('\n')
              : null,
          },
        })

        logger.info({
          importId,
          totalRecords: result.totalRecords,
          processedRecords: result.processedRecords,
          errorCount: result.errorCount,
        }, 'Importação concluída')

        if (result.errorCount > 0) {
          logger.warn({ importId, errors: result.errorDetails }, 'Importação concluída com erros parciais')
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Erro desconhecido'

        await db.import.update({
          where: { id: importId },
          data: {
            status: 'failed',
            errorDetails: message,
          },
        })

        logger.error({ importId, error: message }, 'Importação falhou')
      }
    },
  )

  logger.info('Worker escutando fila de importações')
}

async function processImportData(data: ImportFileData): Promise<ProcessingResult> {
  const db = prisma()
  const errors: string[] = []
  let totalRecords = 0
  let processedRecords = 0

  totalRecords +=
    (data.students?.length ?? 0) +
    (data.plans?.length ?? 0) +
    (data.subscriptions?.length ?? 0) +
    (data.payments?.length ?? 0)

  await db.$transaction(async (tx) => {
    for (const student of data.students ?? []) {
      try {
        if (student.cpf && !isValidCpf(student.cpf)) {
          errors.push(`CPF inválido para ${student.email}: ${student.cpf}`)
          continue
        }

        await tx.student.upsert({
          where: { email: student.email },
          update: { name: student.name, cpf: student.cpf },
          create: { name: student.name, email: student.email, cpf: student.cpf },
        })
        processedRecords++
      } catch (err) {
        errors.push(`Erro ao processar aluno ${student.email}: ${(err as Error).message}`)
      }
    }

    for (const plan of data.plans ?? []) {
      try {
        await tx.plan.upsert({
          where: { code: plan.code },
          update: { name: plan.name, price: plan.price },
          create: { code: plan.code, name: plan.name, price: plan.price },
        })
        processedRecords++
      } catch (err) {
        errors.push(`Erro ao processar plano ${plan.code}: ${(err as Error).message}`)
      }
    }

    for (const sub of data.subscriptions ?? []) {
      try {
        const student = await tx.student.findUnique({
          where: { email: sub.studentEmail },
        })
        if (!student) {
          errors.push(`Aluno não encontrado para assinatura: ${sub.studentEmail}`)
          continue
        }

        const plan = await tx.plan.findUnique({
          where: { code: sub.planCode },
        })
        if (!plan) {
          errors.push(`Plano não encontrado para assinatura: ${sub.planCode}`)
          continue
        }

        const startDate = new Date(sub.startDate)

        await tx.subscription.upsert({
          where: {
            studentId_planId_startDate: {
              studentId: student.id,
              planId: plan.id,
              startDate,
            },
          },
          update: {},
          create: {
            studentId: student.id,
            planId: plan.id,
            startDate,
            status: 'active',
          },
        })
        processedRecords++
      } catch (err) {
        errors.push(`Erro ao processar assinatura ${sub.studentEmail}/${sub.planCode}: ${(err as Error).message}`)
      }
    }

    for (const payment of data.payments ?? []) {
      try {
        const student = await tx.student.findUnique({
          where: { email: payment.studentEmail },
        })
        if (!student) {
          errors.push(`Aluno não encontrado para pagamento: ${payment.studentEmail}`)
          continue
        }

        const plan = await tx.plan.findUnique({
          where: { code: payment.planCode },
        })
        if (!plan) {
          errors.push(`Plano não encontrado para pagamento: ${payment.planCode}`)
          continue
        }

        const startDate = new Date(payment.startDate)
        const subscription = await tx.subscription.findUnique({
          where: {
            studentId_planId_startDate: {
              studentId: student.id,
              planId: plan.id,
              startDate,
            },
          },
        })
        if (!subscription) {
          errors.push(`Assinatura não encontrada para pagamento: ${payment.studentEmail}/${payment.planCode}/${payment.startDate}`)
          continue
        }

        const existingPayments = await tx.payment.aggregate({
          where: { subscriptionId: subscription.id },
          _sum: { amount: true },
        })

        const currentTotal = Number(existingPayments._sum.amount ?? 0)
        const newTotal = currentTotal + Number(payment.amount)
        const planPrice = Number(plan.price)

        if (newTotal > planPrice) {
          errors.push(
            `Pagamento excede valor do plano para ${payment.studentEmail}/${payment.planCode}: ` +
            `total seria R$${newTotal.toFixed(2)}, plano custa R$${planPrice.toFixed(2)}`
          )
          continue
        }

        await tx.payment.create({
          data: {
            subscriptionId: subscription.id,
            amount: payment.amount,
            paidAt: new Date(payment.paidAt),
          },
        })
        processedRecords++
      } catch (err) {
        errors.push(`Erro ao processar pagamento: ${(err as Error).message}`)
      }
    }
  })

  return {
    totalRecords,
    processedRecords,
    errorCount: errors.length,
    errorDetails: errors,
  }
}
