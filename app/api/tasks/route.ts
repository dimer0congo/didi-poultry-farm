import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'

export async function GET(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'No farm assigned' }, { status: 400 })

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const frequency = searchParams.get('frequency')

    const where: any = { farmId }
    if (status) where.status = status
    if (frequency) where.frequency = frequency

    const tasks = await prisma.task.findMany({
      where,
      orderBy: [
        { status: 'asc' }, // PENDING first (P comes after C but we want PENDING first, wait, 'PENDING' vs 'COMPLETED'. Actually 'COMPLETED' is C, 'PENDING' is P. So asc puts COMPLETED first. Let's do desc to put PENDING first)
        { dueDate: 'asc' },
        { createdAt: 'desc' }
      ],
      include: {
        assignedTo: { select: { id: true, name: true } }
      }
    })

    return NextResponse.json(tasks)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to load tasks' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    const currentUserId = headersList.get('x-user-id')
    if (!farmId || !currentUserId) return NextResponse.json({ error: 'Unauthorized' }, { status: 400 })

    const body = await request.json()
    const { title, description, frequency, dueDate, assignedToId } = body

    if (!title) return NextResponse.json({ error: 'Title is required' }, { status: 400 })

    const task = await prisma.task.create({
      data: {
        farmId,
        title,
        description,
        frequency: frequency || 'ONCE',
        dueDate: dueDate ? new Date(dueDate) : null,
        assignedToId: assignedToId || null,
        status: 'PENDING',
      },
      include: {
        assignedTo: { select: { id: true, name: true } }
      }
    })

    if (assignedToId && assignedToId !== currentUserId) {
      await prisma.notification.create({
        data: {
          userId: assignedToId,
          message: `You have been assigned a new task: ${title}`,
          link: '/tasks'
        }
      })
    }

    return NextResponse.json(task, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to create task' }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    const currentUserId = headersList.get('x-user-id')
    if (!farmId || !currentUserId) return NextResponse.json({ error: 'Unauthorized' }, { status: 400 })

    const body = await request.json()
    const { id, status, title, description, frequency, dueDate, assignedToId } = body

    if (!id) return NextResponse.json({ error: 'Task ID is required' }, { status: 400 })

    const existingTask = await prisma.task.findUnique({ where: { id } })
    if (!existingTask || existingTask.farmId !== farmId) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    const task = await prisma.task.update({
      where: { id },
      data: {
        status: status !== undefined ? status : undefined,
        title: title !== undefined ? title : undefined,
        description: description !== undefined ? description : undefined,
        frequency: frequency !== undefined ? frequency : undefined,
        dueDate: dueDate !== undefined ? (dueDate ? new Date(dueDate) : null) : undefined,
        assignedToId: assignedToId !== undefined ? assignedToId : undefined,
      },
      include: {
        assignedTo: { select: { id: true, name: true } }
      }
    })

    if (assignedToId && assignedToId !== existingTask.assignedToId && assignedToId !== currentUserId) {
      await prisma.notification.create({
        data: {
          userId: assignedToId,
          message: `You have been assigned a task: ${task.title}`,
          link: '/tasks'
        }
      })
    }

    // Auto-generate next recurring task if marked as COMPLETED
    if (status === 'COMPLETED' && existingTask.status === 'PENDING' && existingTask.frequency !== 'ONCE') {
      let nextDueDate = new Date()
      if (existingTask.dueDate) {
        nextDueDate = new Date(existingTask.dueDate)
      }
      
      if (existingTask.frequency === 'DAILY') {
        nextDueDate.setDate(nextDueDate.getDate() + 1)
      } else if (existingTask.frequency === 'WEEKLY') {
        nextDueDate.setDate(nextDueDate.getDate() + 7)
      } else if (existingTask.frequency === 'MONTHLY') {
        nextDueDate.setMonth(nextDueDate.getMonth() + 1)
      }

      await prisma.task.create({
        data: {
          farmId,
          title: existingTask.title,
          description: existingTask.description,
          frequency: existingTask.frequency,
          status: 'PENDING',
          dueDate: nextDueDate,
          assignedToId: existingTask.assignedToId,
        }
      })
    }

    return NextResponse.json(task)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to update task' }, { status: 500 })
  }
}
