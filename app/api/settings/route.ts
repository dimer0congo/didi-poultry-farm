import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import bcrypt from 'bcryptjs'

export async function GET() {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    const userId = headersList.get('x-user-id')

    if (!farmId || !userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const farm = await prisma.farm.findUnique({
      where: { id: farmId },
      include: {
        users: {
          where: { deletedAt: null },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            createdAt: true,
          },
        },
      },
    })

    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    })

    return NextResponse.json({ farm, currentUser })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to load settings data' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    const userId = headersList.get('x-user-id')
    const userRole = headersList.get('x-user-role')

    if (!farmId || !userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { action } = body

    // 1. Update Farm Details
    if (action === 'update_farm') {
      if (userRole !== 'OWNER' && userRole !== 'MANAGER') {
        return NextResponse.json({ error: 'Only owners and managers can update farm details' }, { status: 403 })
      }

      const { name, location } = body
      if (!name) return NextResponse.json({ error: 'Farm name is required' }, { status: 400 })

      const farm = await prisma.farm.update({
        where: { id: farmId },
        data: { name, location: location || null },
      })
      return NextResponse.json(farm)
    }

    // 2. Add / Invite Team Member
    if (action === 'invite_member') {
      if (userRole !== 'OWNER' && userRole !== 'MANAGER') {
        return NextResponse.json({ error: 'Only owners and managers can add team members' }, { status: 403 })
      }

      const { name, email, password, role } = body
      if (!name || !email || !password || !role) {
        return NextResponse.json({ error: 'All fields (name, email, password, role) are required' }, { status: 400 })
      }

      const existing = await prisma.user.findUnique({ where: { email } })
      if (existing) {
        return NextResponse.json({ error: 'Email already registered' }, { status: 409 })
      }

      const passwordHash = await bcrypt.hash(password, 12)
      const newUser = await prisma.user.create({
        data: {
          name,
          email,
          passwordHash,
          role,
          farmId,
        },
      })

      return NextResponse.json({
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
      }, { status: 201 })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
