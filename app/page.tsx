"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Upload, FileText, Download, Eye, Settings, Code, Server } from "lucide-react"
import { ImageUploader } from "@/components/image-uploader"
import { ProcessingResults } from "@/components/processing-results"
import { DocumentTypeSelector } from "@/components/document-type-selector"
import { ApiSettings } from "@/components/api-settings"
import { ProcessingHistory } from "@/components/processing-history"
import { TemplateManager, type Template } from "@/components/template-manager"
import { ApiDocumentation } from "@/components/api-documentation"
import { ServerMode } from "@/components/server-mode"

export interface ProcessingResult {
  id: string
  timestamp: Date
  filename: string
  documentType: string
  templateId?: string
  provider: "novita"
  status: "processing" | "completed" | "error"
  extractedData?: any
  rawText?: string
  confidence?: number
  processingTime?: number
  error?: string
}

export default function OCRProcessor() {
  const [results, setResults] = useState<ProcessingResult[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [selectedDocumentType, setSelectedDocumentType] = useState("general")
  const [templates, setTemplates] = useState<Template[]>([])
  const [selectedTemplate, setSelectedTemplate] = useState<string>("")

  useEffect(() => {
    const savedTemplates = localStorage.getItem("ocr-templates")
    if (savedTemplates) {
      try {
        const parsedTemplates = JSON.parse(savedTemplates)
        setTemplates(
          parsedTemplates.map((t: any) => ({
            ...t,
            createdAt: new Date(t.createdAt),
            updatedAt: new Date(t.updatedAt),
          })),
        )
      } catch (error) {
        console.error("Error loading templates:", error)
      }
    }
  }, [])

  const handleTemplatesChange = (newTemplates: Template[]) => {
    setTemplates(newTemplates)
    localStorage.setItem("ocr-templates", JSON.stringify(newTemplates))
  }

  const handleImageProcess = async (file: File) => {
    console.log("[v0] Checking for Novita API key in localStorage...")
    const novitaApiKey = localStorage.getItem("novita_api_key")
    console.log("[v0] API key found:", novitaApiKey ? "Yes (length: " + novitaApiKey.length + ")" : "No")

    if (
      !novitaApiKey ||
      novitaApiKey.trim().length < 10 ||
      novitaApiKey.includes("Ingresa tu clave") ||
      novitaApiKey.includes("Por favor") ||
      novitaApiKey.startsWith("Por favor")
    ) {
      console.log("[v0] Invalid or placeholder API key detected")
      alert(
        "Por favor configura tu clave API de Novita en la pestaña de Configuración. Asegúrate de ingresar una clave válida, no el texto de ejemplo.",
      )
      return
    }

    console.log("[v0] API key validation passed, proceeding with processing")
    console.log("[v0] Selected document type:", selectedDocumentType)
    console.log("[v0] Selected template:", selectedTemplate)

    const resultId = `${Date.now()}-novita`
    const newResult: ProcessingResult = {
      id: resultId,
      timestamp: new Date(),
      filename: file.name,
      documentType: selectedDocumentType,
      templateId: selectedTemplate || undefined,
      provider: "novita",
      status: "processing",
    }

    setResults((prev) => [newResult, ...prev])
    setIsProcessing(true)

    try {
      const formData = new FormData()
      formData.append("image", file)
      formData.append("documentType", selectedDocumentType)
      formData.append("apiKey", novitaApiKey)
      formData.append("existingTemplates", JSON.stringify(templates))
      console.log("[v0] Sending request with document type:", selectedDocumentType)
      console.log("[v0] Sending templates count:", templates.length)

      if (selectedTemplate) {
        const template = templates.find((t) => t.id === selectedTemplate)
        if (template) {
          formData.append("template", JSON.stringify(template))
          console.log("[v0] Using template:", template.name)
        }
      }

      console.log("[v0] Making API request to /api/process-image")
      const response = await fetch("/api/process-image", {
        method: "POST",
        body: formData,
      })

      console.log("[v0] API response status:", response.status)
      if (!response.ok) {
        const errorText = await response.text()
        console.log("[v0] API error response:", errorText)
        throw new Error(`Error ${response.status}: ${response.statusText}`)
      }

      const result = await response.json()

      setResults((prev) =>
        prev.map((r) =>
          r.id === resultId
            ? {
                ...r,
                status: "completed",
                extractedData: result.extractedData,
                rawText: result.rawText,
                confidence: result.confidence,
                processingTime: result.processingTime,
              }
            : r,
        ),
      )
    } catch (error) {
      console.log("[v0] Processing error:", error)
      setResults((prev) =>
        prev.map((r) =>
          r.id === resultId
            ? {
                ...r,
                status: "error",
                error: error instanceof Error ? error.message : "Error desconocido",
              }
            : r,
        ),
      )
    }

    setIsProcessing(false)
  }

  const exportResults = () => {
    const completedResults = results.filter((r) => r.status === "completed")
    const dataStr = JSON.stringify(completedResults, null, 2)
    const dataUri = "data:application/json;charset=utf-8," + encodeURIComponent(dataStr)

    const exportFileDefaultName = `ocr-results-${new Date().toISOString().split("T")[0]}.json`

    const linkElement = document.createElement("a")
    linkElement.setAttribute("href", dataUri)
    linkElement.setAttribute("download", exportFileDefaultName)
    linkElement.click()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">Procesador OCR Inteligente</h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-6">
            Extrae texto estructurado de imágenes usando IA avanzada
          </p>
          <div className="flex justify-center gap-4 mb-6">
            <Badge variant="secondary" className="px-3 py-1">
              <Eye className="w-4 h-4 mr-1" />
              Novita AI
            </Badge>
          </div>
        </div>

        <Tabs defaultValue="process" className="w-full">
          <TabsList className="grid w-full grid-cols-7">
            <TabsTrigger value="process">
              <Upload className="w-4 h-4 mr-2" />
              Procesar
            </TabsTrigger>
            <TabsTrigger value="templates">
              <FileText className="w-4 h-4 mr-2" />
              Plantillas
            </TabsTrigger>
            <TabsTrigger value="results">
              <FileText className="w-4 h-4 mr-2" />
              Resultados
            </TabsTrigger>
            <TabsTrigger value="history">
              <Download className="w-4 h-4 mr-2" />
              Historial
            </TabsTrigger>
            <TabsTrigger value="apis">
              <Code className="w-4 h-4 mr-2" />
              APIs
            </TabsTrigger>
            <TabsTrigger value="server">
              <Server className="w-4 h-4 mr-2" />
              Servidor
            </TabsTrigger>
            <TabsTrigger value="settings">
              <Settings className="w-4 h-4 mr-2" />
              Configuración
            </TabsTrigger>
          </TabsList>

          <TabsContent value="process" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Subir Imagen</CardTitle>
                    <CardDescription>Arrastra y suelta una imagen o haz clic para seleccionar</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ImageUploader onImageSelect={handleImageProcess} isProcessing={isProcessing} />
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-6">
                <DocumentTypeSelector selectedType={selectedDocumentType} onTypeChange={setSelectedDocumentType} />

                {templates.filter((t) => t.documentType === selectedDocumentType).length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Plantilla Personalizada</CardTitle>
                      <CardDescription>Selecciona una plantilla para extracción específica</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <Button
                          variant={selectedTemplate === "" ? "default" : "outline"}
                          className="w-full justify-start"
                          onClick={() => setSelectedTemplate("")}
                        >
                          Sin plantilla (usar tipo de documento)
                        </Button>
                        {templates
                          .filter((template) => template.documentType === selectedDocumentType)
                          .map((template) => (
                            <Button
                              key={template.id}
                              variant={selectedTemplate === template.id ? "default" : "outline"}
                              className="w-full justify-start"
                              onClick={() => setSelectedTemplate(template.id)}
                            >
                              <div className="text-left">
                                <div className="font-medium">{template.name}</div>
                                <div className="text-xs text-muted-foreground">{template.fields.length} campos</div>
                              </div>
                            </Button>
                          ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="templates">
            <TemplateManager
              templates={templates}
              onTemplatesChange={handleTemplatesChange}
              selectedTemplate={selectedTemplate}
              onTemplateSelect={setSelectedTemplate}
              selectedDocumentType={selectedDocumentType}
            />
          </TabsContent>

          <TabsContent value="results">
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-semibold">Resultados de Procesamiento</h2>
                <Button onClick={exportResults} disabled={results.length === 0}>
                  <Download className="w-4 h-4 mr-2" />
                  Exportar JSON
                </Button>
              </div>
              <ProcessingResults results={results} />
            </div>
          </TabsContent>

          <TabsContent value="history">
            <ProcessingHistory results={results} />
          </TabsContent>

          <TabsContent value="apis">
            <ApiDocumentation />
          </TabsContent>

          <TabsContent value="server">
            <ServerMode />
          </TabsContent>

          <TabsContent value="settings">
            <ApiSettings />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
