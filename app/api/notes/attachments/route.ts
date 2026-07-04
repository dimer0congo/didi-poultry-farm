import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'

function detectPlatform(url: string): string | null {
  if (/(?:youtube\.com|youtu\.be)/i.test(url)) return 'YOUTUBE'
  if (/(?:tiktok\.com)/i.test(url)) return 'TIKTOK'
  return null
}

function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ]
  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match) return match[1]
  }
  return null
}

function extractTikTokUrl(url: string): string {
  // Clean up tiktok URLs — return as-is for embed
  return url.trim()
}

export async function GET(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'Unauthorized' }, { status: 400 })

    const { searchParams } = new URL(request.url)
    const noteId = searchParams.get('noteId')

    if (!noteId) return NextResponse.json({ error: 'noteId is required' }, { status: 400 })

    // Verify the note belongs to this farm
    const note = await prisma.note.findUnique({ where: { id: noteId } })
    if (!note || note.farmId !== farmId) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 })
    }

    const attachments = await prisma.noteAttachment.findMany({
      where: { noteId },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(attachments)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to load attachments' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'Unauthorized' }, { status: 400 })

    const body = await request.json()
    const { noteId, type, url, fileName, fileSize } = body

    if (!noteId || !type || !url) {
      return NextResponse.json({ error: 'noteId, type, and url are required' }, { status: 400 })
    }

    // Verify the note belongs to this farm
    const note = await prisma.note.findUnique({ where: { id: noteId } })
    if (!note || note.farmId !== farmId || note.deletedAt) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 })
    }

    let platform: string | null = null
    if (type === 'VIDEO_LINK') {
      platform = detectPlatform(url)
    }

    const attachment = await prisma.noteAttachment.create({
      data: {
        noteId,
        type,
        url,
        fileName: fileName || null,
        fileSize: fileSize || null,
        platform,
      },
    })

    return NextResponse.json(attachment, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to create attachment' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'Unauthorized' }, { status: 400 })

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) return NextResponse.json({ error: 'Attachment ID is required' }, { status: 400 })

    const attachment = await prisma.noteAttachment.findUnique({
      where: { id },
      include: { note: { select: { farmId: true } } },
    })

    if (!attachment || attachment.note.farmId !== farmId) {
      return NextResponse.json({ error: 'Attachment not found' }, { status: 404 })
    }

    await prisma.noteAttachment.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Failed to delete attachment' }, { status: 500 })
  }
}
