import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'

export async function GET(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'No farm assigned' }, { status: 400 })

    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')
    const search = searchParams.get('search')

    const where: Record<string, unknown> = { farmId, deletedAt: null }
    if (category && category !== 'ALL') where.category = category
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { content: { contains: search } },
      ]
    }

    const notes = await prisma.note.findMany({
      where,
      orderBy: [
        { pinned: 'desc' },
        { updatedAt: 'desc' },
      ],
      include: {
        author: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json(notes)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to load notes' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    const userId = headersList.get('x-user-id')
    if (!farmId || !userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 400 })

    const body = await request.json()
    const { title, content, category, color } = body

    if (!title) return NextResponse.json({ error: 'Title is required' }, { status: 400 })

    const note = await prisma.note.create({
      data: {
        farmId,
        authorId: userId,
        title,
        content: content || '',
        category: category || 'GENERAL',
        color: color || 'default',
      },
      include: {
        author: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json(note, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to create note' }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'Unauthorized' }, { status: 400 })

    const body = await request.json()
    const { id, title, content, category, color, pinned } = body

    if (!id) return NextResponse.json({ error: 'Note ID is required' }, { status: 400 })

    const existing = await prisma.note.findUnique({ where: { id } })
    if (!existing || existing.farmId !== farmId || existing.deletedAt) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 })
    }

    const note = await prisma.note.update({
      where: { id },
      data: {
        title: title !== undefined ? title : undefined,
        content: content !== undefined ? content : undefined,
        category: category !== undefined ? category : undefined,
        color: color !== undefined ? color : undefined,
        pinned: pinned !== undefined ? pinned : undefined,
      },
      include: {
        author: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json(note)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to update note' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'Unauthorized' }, { status: 400 })

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) return NextResponse.json({ error: 'Note ID is required' }, { status: 400 })

    const existing = await prisma.note.findUnique({ where: { id } })
    if (!existing || existing.farmId !== farmId) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 })
    }

    // Soft delete
    await prisma.note.update({
      where: { id },
      data: { deletedAt: new Date() },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to delete note' }, { status: 500 })
  }
}
