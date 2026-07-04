import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'

export async function POST(request: Request) {
  try {
    const headersList = await headers()
    const farmId = headersList.get('x-user-farm')
    if (!farmId) return NextResponse.json({ error: 'Unauthorized' }, { status: 400 })

    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    // Validate file size (50MB max)
    const MAX_SIZE = 50 * 1024 * 1024
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'File too large. Maximum size is 50MB.' }, { status: 400 })
    }

    // Validate file type
    const allowedVideoTypes = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska']
    const allowedDocTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'text/plain', 'text/csv',
    ]
    const allAllowed = [...allowedVideoTypes, ...allowedDocTypes]

    if (!allAllowed.includes(file.type)) {
      return NextResponse.json({ error: `File type "${file.type}" is not supported.` }, { status: 400 })
    }

    const isVideo = allowedVideoTypes.includes(file.type)
    const fileType = isVideo ? 'VIDEO_FILE' : 'DOCUMENT'

    // Create upload directory
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'notes', farmId)
    await mkdir(uploadDir, { recursive: true })

    // Generate unique file name
    const ext = path.extname(file.name) || ''
    const baseName = path.basename(file.name, ext).replace(/[^a-zA-Z0-9_-]/g, '_')
    const uniqueName = `${baseName}_${Date.now()}${ext}`
    const filePath = path.join(uploadDir, uniqueName)

    // Write file
    const buffer = Buffer.from(await file.arrayBuffer())
    await writeFile(filePath, buffer)

    // Return the public URL
    const publicUrl = `/uploads/notes/${farmId}/${uniqueName}`

    return NextResponse.json({
      url: publicUrl,
      fileName: file.name,
      fileSize: file.size,
      type: fileType,
    })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 })
  }
}
