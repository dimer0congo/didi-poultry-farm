import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'

export async function GET(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')

    if (!farmId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const users = await prisma.user.findMany({
      where: { 
        farmId,
        deletedAt: null
      },
      select: {
        id: true,
        name: true,
        role: true,
        email: true
      },
      orderBy: { name: 'asc' }
    })

    return NextResponse.json(users)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to load users' }, { status: 500 })
  }
}
