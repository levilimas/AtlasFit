import { prisma } from '../lib/prisma'

interface ListStudentsParams {
  limit: number
  cursor?: string
}

export async function listStudents({ limit, cursor }: ListStudentsParams) {
  const db = prisma()

  const students = await db.student.findMany({
    take: limit + 1,
    orderBy: { createdAt: 'asc' },
    ...(cursor && {
      cursor: { id: cursor },
      skip: 1,
    }),
  })

  const hasMore = students.length > limit
  const data = hasMore ? students.slice(0, limit) : students
  const nextCursor = hasMore ? data[data.length - 1].id : null

  return { data, cursor: nextCursor }
}
