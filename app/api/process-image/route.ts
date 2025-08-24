import { type NextRequest, NextResponse } from "next/server"
import { Buffer } from "buffer"

// Document type schemas for structured extraction
const documentSchemas = {
  invoice: {
    type: "object",
    properties: {
      invoice_number: { type: "string" },
      date: { type: "string" },
      due_date: { type: "string" },
      vendor: {
        type: "object",
        properties: {
          name: { type: "string" },
          address: { type: "string" },
          tax_id: { type: "string" },
        },
      },
      customer: {
        type: "object",
        properties: {
          name: { type: "string" },
          address: { type: "string" },
        },
      },
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            description: { type: "string" },
            quantity: { type: "number" },
            unit_price: { type: "number" },
            total: { type: "number" },
          },
        },
      },
      subtotal: { type: "number" },
      tax: { type: "number" },
      total: { type: "number" },
    },
  },
  receipt: {
    type: "object",
    properties: {
      store_name: { type: "string" },
      store_address: { type: "string" },
      date: { type: "string" },
      time: { type: "string" },
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            price: { type: "number" },
            quantity: { type: "number" },
          },
        },
      },
      subtotal: { type: "number" },
      tax: { type: "number" },
      total: { type: "number" },
      payment_method: { type: "string" },
    },
  },
  id_document: {
    type: "object",
    properties: {
      document_type: { type: "string" },
      document_number: { type: "string" },
      full_name: { type: "string" },
      date_of_birth: { type: "string" },
      expiry_date: { type: "string" },
      issuing_authority: { type: "string" },
      nationality: { type: "string" },
    },
  },
  automotive_title: {
    type: "object",
    properties: {
      vehicle_make: { type: "string" },
      vehicle_model: { type: "string" },
      vehicle_year: { type: "string" },
      vin_number: { type: "string" },
      license_plate: { type: "string" },
      engine_number: { type: "string" },
      chassis_number: { type: "string" },
      owner_name: { type: "string" },
      owner_address: { type: "string" },
      owner_id: { type: "string" },
      title_number: { type: "string" },
      issue_date: { type: "string" },
      registration_date: { type: "string" },
      vehicle_color: { type: "string" },
      fuel_type: { type: "string" },
    },
  },
  general: {
    type: "object",
    properties: {
      extracted_text: { type: "string" },
      key_information: {
        type: "array",
        items: { type: "string" },
      },
    },
  },
}

// Predefined DNI templates for automatic detection
const dniTemplates = {
  dni_frente: {
    name: "DNI Frente",
    fields: [
      {
        label: "apellidos",
        description: "Los apellidos de la persona, generalmente en la primera línea de texto principal",
      },
      {
        label: "nombres",
        description: "Los nombres de la persona, generalmente en la segunda línea de texto principal",
      },
      { label: "numero_documento", description: "El número de DNI, generalmente precedido por 'DNI' o 'N°'" },
      { label: "fecha_nacimiento", description: "La fecha de nacimiento en formato DD/MM/AAAA" },
      { label: "lugar_nacimiento", description: "El lugar de nacimiento de la persona" },
      { label: "sexo", description: "El sexo de la persona (M/F o Masculino/Femenino)" },
      { label: "estado_civil", description: "El estado civil de la persona" },
      { label: "fecha_emision", description: "La fecha de emisión del documento" },
      { label: "fecha_vencimiento", description: "La fecha de vencimiento del documento" },
    ],
  },
  dni_dorso: {
    name: "DNI Dorso",
    fields: [
      { label: "domicilio", description: "La dirección completa del domicilio" },
      { label: "observaciones", description: "Cualquier observación o nota adicional en el documento" },
      { label: "codigo_barras", description: "El código de barras si es visible como texto" },
      { label: "numero_tramite", description: "El número de trámite del documento" },
      { label: "ejemplar", description: "El número de ejemplar (A, B, C, etc.)" },
    ],
  },
}

function generateCustomPrompt(template: any, documentType: string) {
  const fields = template.fields
    .map((field: any) => {
      return `"${field.label}": "${field.description}"`
    })
    .join(", ")

  return `Extract structured data from this ${documentType} image following these specific field requirements:

${template.fields.map((field: any) => `- ${field.label}: ${field.description}`).join("\n")}

Return the data as JSON with these exact field names: {${fields}}

Be precise and extract all visible text accurately according to the field descriptions.`
}

function generateSchemaFromTemplate(template: any) {
  const properties: any = {}

  template.fields.forEach((field: any) => {
    properties[field.label.toLowerCase().replace(/\s+/g, "_")] = {
      type: "string",
      description: field.description,
    }
  })

  return {
    type: "object",
    properties,
  }
}

async function processWithNovita(imageBase64: string, documentType: string, apiKey: string, template?: any) {
  const startTime = Date.now()

  try {
    if (!apiKey) {
      throw new Error("API key is required")
    }

    let schema, prompt

    if (template) {
      schema = generateSchemaFromTemplate(template)
      prompt = generateCustomPrompt(template, documentType)
    } else {
      schema = documentSchemas[documentType as keyof typeof documentSchemas]
      prompt = `Extract structured data from this ${documentType} image. Return the data as JSON following this schema: ${JSON.stringify(schema)}. Be precise and extract all visible text accurately.`
    }

    console.log("[v0] Novita API request starting...")

    const response = await fetch("https://api.novita.ai/v3/openai/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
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
                text: prompt,
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:image/jpeg;base64,${imageBase64}`,
                },
              },
            ],
          },
        ],
        max_tokens: 2000,
        temperature: 0.1,
      }),
    })

    console.log("[v0] Novita API response status:", response.status)

    if (!response.ok) {
      const errorText = await response.text()
      console.error("[v0] Novita API error response:", errorText)
      throw new Error(`Novita API error: ${response.status} - ${errorText}`)
    }

    const result = await response.json()
    const processingTime = Date.now() - startTime

    let extractedData
    try {
      const content = result.choices[0].message.content
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        extractedData = JSON.parse(jsonMatch[0])
      } else {
        extractedData = { raw_text: content }
      }
    } catch (parseError) {
      extractedData = { raw_text: result.choices[0].message.content }
    }

    return {
      extractedData,
      rawText: result.choices[0].message.content,
      confidence: 0.8,
      processingTime,
    }
  } catch (error) {
    console.error("[v0] Novita processing error:", error)
    throw new Error(`Novita processing failed: ${error instanceof Error ? error.message : "Unknown error"}`)
  }
}

async function detectDNIFrente(imageBase64: string, apiKey: string): Promise<boolean> {
  try {
    const response = await fetch("https://api.novita.ai/v3/openai/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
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
                text: "Extract all visible text from this image and return it as plain text.",
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:image/jpeg;base64,${imageBase64}`,
                },
              },
            ],
          },
        ],
        max_tokens: 1000,
        temperature: 0.1,
      }),
    })

    if (!response.ok) {
      console.error("[v0] Text extraction failed:", response.status)
      return false
    }

    const result = await response.json()
    const extractedText = result.choices[0].message.content.trim()
    console.log("[v0] Extracted text for DNI detection:", extractedText.substring(0, 200) + "...")

    // Check if the text contains "Apellido / Surname" which indicates DNI frente
    const isFrente = extractedText.includes("Apellido / Surname")
    console.log("[v0] DNI frente detection (contains 'Apellido / Surname'):", isFrente)

    return isFrente
  } catch (error) {
    console.error("[v0] DNI detection error:", error)
    return false
  }
}

async function findTemplatesByDocumentType(documentType: string, existingTemplates: any[]): Promise<any[]> {
  return existingTemplates.filter((t) => t.documentType === documentType)
}

async function findTemplateByName(templateName: string, existingTemplates: any[]): Promise<any | null> {
  return (
    existingTemplates.find((t) => t.name.toLowerCase().includes(templateName.toLowerCase()) || t.id === templateName) ||
    null
  )
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const image = formData.get("image") as File
    const documentType = formData.get("documentType") as string
    const templateData = formData.get("template") as string
    const apiKey = formData.get("apiKey") as string
    const existingTemplatesData = formData.get("existingTemplates") as string

    console.log("[v0] Received document type:", documentType)
    console.log("[v0] Received API key:", apiKey ? `Yes (length: ${apiKey.length})` : "No")
    console.log("[v0] API key first 10 chars:", apiKey ? apiKey.substring(0, 10) + "..." : "N/A")

    if (!image) {
      return NextResponse.json({ error: "No image provided" }, { status: 400 })
    }

    if (!apiKey) {
      console.log("[v0] API key validation failed - no key provided")
      return NextResponse.json({ error: "API key is required" }, { status: 400 })
    }

    if (apiKey.trim().length === 0) {
      console.log("[v0] API key validation failed - empty key")
      return NextResponse.json({ error: "API key cannot be empty" }, { status: 400 })
    }

    const bytes = await image.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const imageBase64 = buffer.toString("base64")

    let template = null
    if (templateData) {
      try {
        template = JSON.parse(templateData)
      } catch (error) {
        console.error("Error parsing template:", error)
      }
    }

    let existingTemplates = []
    if (existingTemplatesData) {
      try {
        existingTemplates = JSON.parse(existingTemplatesData)
        console.log("[v0] Loaded existing templates:", existingTemplates.length)

        // Filter templates by document type
        const filteredTemplates = await findTemplatesByDocumentType(documentType, existingTemplates)
        console.log("[v0] Templates for document type", documentType + ":", filteredTemplates.length)
      } catch (error) {
        console.error("Error parsing existing templates:", error)
      }
    }

    if (documentType === "id_document" && !template) {
      console.log("[v0] Detecting DNI side (frente/dorso) using text analysis...")
      const isFrente = await detectDNIFrente(imageBase64, apiKey.trim())
      console.log("[v0] DNI frente detection result:", isFrente)

      if (isFrente) {
        console.log("[v0] Text indicates DNI frente - looking for DNI frente template")
        template = await findTemplateByName("dni_frente", existingTemplates)
        if (!template) {
          console.log("[v0] DNI frente template not found, using default")
          template = dniTemplates.dni_frente
        }
      } else {
        console.log("[v0] Text indicates DNI dorso - looking for DNI dorso template")
        template = await findTemplateByName("dni_dorso", existingTemplates)
        if (!template) {
          console.log("[v0] DNI dorso template not found, using default")
          template = dniTemplates.dni_dorso
        }
      }
    }

    const result = await processWithNovita(imageBase64, documentType, apiKey.trim(), template)

    return NextResponse.json(result)
  } catch (error) {
    console.error("Processing error:", error)
    return NextResponse.json({ error: error instanceof Error ? error.message : "Processing failed" }, { status: 500 })
  }
}
