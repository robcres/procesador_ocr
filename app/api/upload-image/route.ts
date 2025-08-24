import { type NextRequest, NextResponse } from "next/server"
import { writeFile, mkdir } from "fs/promises"
import path from "path"

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get("file") as File
    const documentType = (formData.get("documentType") as string) || "general"

    if (!file) {
      return NextResponse.json({ error: "No se proporcionó archivo" }, { status: 400 })
    }

    // Crear directorio basado en el tipo de documento
    const uploadDir = path.join(process.cwd(), "public", "uploads", documentType)
    await mkdir(uploadDir, { recursive: true })

    // Generar nombre único para el archivo
    const timestamp = Date.now()
    const extension = path.extname(file.name)
    const filename = `${timestamp}${extension}`
    const filepath = path.join(uploadDir, filename)

    // Guardar archivo
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    await writeFile(filepath, buffer)

    // Retornar la ruta relativa para usar en la API
    const relativePath = `/uploads/${documentType}/${filename}`

    return NextResponse.json({
      success: true,
      imagePath: relativePath,
      filename,
      documentType,
    })
  } catch (error) {
    console.error("Error uploading file:", error)
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 })
  }
}
