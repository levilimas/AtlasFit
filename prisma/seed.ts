import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma/client'

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL || 'postgresql://atlasfit:atlasfit@localhost:5432/atlasfit',
})
const prisma = new PrismaClient({ adapter })

async function main() {
  const student1 = await prisma.student.upsert({
    where: { email: 'joao@email.com' },
    update: {},
    create: {
      name: 'João Silva',
      email: 'joao@email.com',
      cpf: '12345678909',
    },
  })

  const student2 = await prisma.student.upsert({
    where: { email: 'maria@email.com' },
    update: {},
    create: {
      name: 'Maria Santos',
      email: 'maria@email.com',
    },
  })

  const planMensal = await prisma.plan.upsert({
    where: { code: 'MENSAL' },
    update: {},
    create: {
      code: 'MENSAL',
      name: 'Plano Mensal',
      price: 99.9,
    },
  })

  const planTrimestral = await prisma.plan.upsert({
    where: { code: 'TRIMESTRAL' },
    update: {},
    create: {
      code: 'TRIMESTRAL',
      name: 'Plano Trimestral',
      price: 249.9,
    },
  })

  const sub1 = await prisma.subscription.upsert({
    where: {
      studentId_planId_startDate: {
        studentId: student1.id,
        planId: planMensal.id,
        startDate: new Date('2025-01-01'),
      },
    },
    update: {},
    create: {
      studentId: student1.id,
      planId: planMensal.id,
      startDate: new Date('2025-01-01'),
      status: 'active',
    },
  })

  await prisma.payment.create({
    data: {
      subscriptionId: sub1.id,
      amount: 99.9,
      paidAt: new Date('2025-01-05'),
    },
  })

  console.log('Seed executado com sucesso!')
  console.log({ student1, student2, planMensal, planTrimestral, sub1 })
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
