import { type NextRequest, NextResponse } from "next/server"
import fs from "fs"
import path from "path"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { imagePath, documentType = "general", templateId } = body

    console.log("[v0] Programmatic API - Processing image:", imagePath)
    console.log("[v0] Document type:", documentType)
    console.log("[v0] Template ID:", templateId)

    // Verificar que la imagen existe
    const fullImagePath = path.join(process.cwd(), "public", imagePath)
    if (!fs.existsSync(fullImagePath)) {
      return NextResponse.json(
        { success: false, error: "Imagen no encontrada en la ruta especificada" },
        { status: 404 },
      )
    }

    // Obtener la clave API de Novita desde variables de entorno
    const novitaApiKey = process.env.NOVITA_API_KEY
    if (!novitaApiKey) {
      return NextResponse.json(
        { success: false, error: "Clave API de Novita no configurada en el servidor" },
        { status: 500 },
      )
    }

    // Leer la imagen y convertirla a base64
    const imageBuffer = fs.readFileSync(fullImagePath)
    const base64Image = imageBuffer.toString("base64")
    const mimeType = imagePath.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg"

    // Cargar plantillas desde localStorage (simulado con archivo JSON)
    let templates = []
    try {
      const templatesPath = path.join(process.cwd(), "data", "templates.json")
      if (fs.existsSync(templatesPath)) {
        const templatesData = fs.readFileSync(templatesPath, "utf8")
        templates = JSON.parse(templatesData)
      }
    } catch (error) {
      console.log("[v0] No se pudieron cargar las plantillas:", error)
    }

    // Buscar plantilla específica si se proporcionó templateId
    let selectedTemplate = null
    if (templateId) {
      selectedTemplate = templates.find((t: any) => t.id === templateId)
      console.log("[v0] Template found:", selectedTemplate ? selectedTemplate.name : "Not found")
    }

    // Lógica de detección automática para documentos de identidad
    let finalTemplate = selectedTemplate
    if (documentType === "id_document" && !selectedTemplate) {
      console.log("[v0] Auto-detecting DNI front/back...")

      // Primer paso: extraer texto para detectar si es frente o dorso
      const detectionResponse = await fetch("https://api.novita.ai/v3/openai/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${novitaApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "qwen/qwen2.5-vl-72b-instruct",
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: "Extrae todo el texto visible en esta imagen de documento de identidad argentino. Responde solo con el texto extraído, sin comentarios adicionales.",
                },
                {
                  type: "image_url",
                  image_url: {
                    url: `data:${mimeType};base64,${base64Image}`,
                  },
                },
              ],
            },
          ],
          max_tokens: 1000,
          temperature: 0.1,
        }),
      })

      if (detectionResponse.ok) {
        const detectionResult = await detectionResponse.json()
        const extractedText = detectionResult.choices[0]?.message?.content || ""
        console.log("[v0] Extracted text for detection:", extractedText.substring(0, 200))

        // Detectar si es frente o dorso basado en el texto
        const isFront = extractedText.includes("Apellido / Surname")
        const templateName = isFront ? "dni_frente" : "dni_dorso"

        console.log("[v0] Detected as:", isFront ? "front" : "back")

        // Buscar plantilla correspondiente
        finalTemplate = templates.find(
          (t: any) => t.name.toLowerCase().includes(templateName) || t.id.toLowerCase().includes(templateName),
        )

        console.log("[v0] Auto-selected template:", finalTemplate ? finalTemplate.name : "None found")
      }
    }

    // Construir el prompt basado en la plantilla o tipo de documento
    const systemPrompt =
      "Eres un experto en extracción de texto OCR. Analiza la imagen y extrae la información solicitada."
    let extractionPrompt = ""
    let jsonSchema = {}

    if (finalTemplate) {
      // Usar plantilla personalizada
      extractionPrompt = `Extrae la siguiente información de la imagen:\n\n`
      const schemaProperties: any = {}

      finalTemplate.fields.forEach((field: any) => {
        extractionPrompt += `- ${field.label}: ${field.description}\n`
        schemaProperties[field.label.toLowerCase().replace(/\s+/g, "_")] = {
          type: "string",
          description: field.description,
        }
      })

      extractionPrompt += `\nDevuelve la información en formato JSON con las claves exactas especificadas.`
      jsonSchema = {
        type: "object",
        properties: schemaProperties,
        required: Object.keys(schemaProperties),
      }
    } else {
      // Usar esquemas predefinidos por tipo de documento
      switch (documentType) {
        case "id_document":
          extractionPrompt = "Extrae la información del documento de identidad argentino."
          jsonSchema = {
            type: "object",
            properties: {
              apellido: { type: "string", description: "Apellido del titular" },
              nombre: { type: "string", description: "Nombre del titular" },
              documento: { type: "string", description: "Número de documento" },
              sexo: { type: "string", description: "Sexo (M/F)" },
              nacionalidad: { type: "string", description: "Nacionalidad" },
              fecha_nacimiento: { type: "string", description: "Fecha de nacimiento" },
              fecha_emision: { type: "string", description: "Fecha de emisión" },
              fecha_vencimiento: { type: "string", description: "Fecha de vencimiento" },
            },
          }
          break
        case "automotive_title":
          extractionPrompt = "Extrae la información del título automotor."
          jsonSchema = {
            type: "object",
            properties: {
              marca: { type: "string", description: "Marca del vehículo" },
              modelo: { type: "string", description: "Modelo del vehículo" },
              año: { type: "string", description: "Año del vehículo" },
              dominio: { type: "string", description: "Dominio/Patente" },
              chasis: { type: "string", description: "Número de chasis" },
              motor: { type: "string", description: "Número de motor" },
              propietario: { type: "string", description: "Nombre del propietario" },
            },
          }
          break
        default:
          extractionPrompt = "Extrae toda la información relevante de la imagen."
          jsonSchema = {
            type: "object",
            properties: {
              extracted_text: { type: "string", description: "Todo el texto extraído" },
              key_information: {
                type: "array",
                items: { type: "string" },
                description: "Información clave identificada",
              },
            },
          }
      }
    }

    // Procesar con Novita AI
    const startTime = Date.now()
    const response = await fetch("https://api.novita.ai/v3/openai/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${novitaApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "qwen/qwen2.5-vl-72b-instruct",
        messages: [
          {
            role: "system",
            content: systemPrompt,
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: extractionPrompt,
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType};base64,${base64Image}`,
                },
              },
            ],
          },
        ],
        max_tokens: 2000,
        temperature: 0.1,
        response_format: { type: "json_object" },
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.log("[v0] Novita API error:", errorText)
      return NextResponse.json({ success: false, error: `Error de Novita API: ${response.status}` }, { status: 500 })
    }

    const result = await response.json()
    const processingTime = (Date.now() - startTime) / 1000

    const extractedData = JSON.parse(result.choices[0]?.message?.content || "{}")
    const rawText =
      typeof extractedData.extracted_text === "string" ? extractedData.extracted_text : JSON.stringify(extractedData)

    return NextResponse.json({
      success: true,
      extractedData,
      rawText,
      confidence: 0.95, // Estimado
      processingTime,
      templateUsed: finalTemplate?.name || "default",
      documentType,
      imagePath,
    })
  } catch (error) {
    console.error("[v0] Programmatic API error:", error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Error interno del servidor" },
      { status: 500 },
    )
  }
}
