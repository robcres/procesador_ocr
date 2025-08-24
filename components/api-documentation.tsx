"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Copy, Play, FileText, Code2 } from "lucide-react"

export function ApiDocumentation() {
  const [testImagePath, setTestImagePath] = useState("/uploads/sample.jpg")
  const [testDocumentType, setTestDocumentType] = useState("general")
  const [testTemplateId, setTestTemplateId] = useState("")
  const [testResponse, setTestResponse] = useState("")
  const [isTestingApi, setIsTestingApi] = useState(false)

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const testApiEndpoint = async () => {
    setIsTestingApi(true)
    setTestResponse("")

    try {
      const response = await fetch("/api/process-image-programmatic", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          imagePath: testImagePath,
          documentType: testDocumentType,
          templateId: testTemplateId || undefined,
        }),
      })

      const result = await response.json()
      setTestResponse(JSON.stringify(result, null, 2))
    } catch (error) {
      setTestResponse(`Error: ${error instanceof Error ? error.message : "Error desconocido"}`)
    }

    setIsTestingApi(false)
  }

  const curlExample = `curl -X POST http://localhost:3000/api/process-image-programmatic \\
  -H "Content-Type: application/json" \\
  -d '{
    "imagePath": "/uploads/documento.jpg",
    "documentType": "id_document",
    "templateId": "dni_frente_template"
  }'`

  const jsExample = `const response = await fetch('/api/process-image-programmatic', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    imagePath: '/uploads/documento.jpg',
    documentType: 'id_document',
    templateId: 'dni_frente_template' // opcional
  })
});

const result = await response.json();
console.log(result);`

  const pythonExample = `import requests
import json

url = "http://localhost:3000/api/process-image-programmatic"
payload = {
    "imagePath": "/uploads/documento.jpg",
    "documentType": "id_document",
    "templateId": "dni_frente_template"  # opcional
}

response = requests.post(url, json=payload)
result = response.json()
print(json.dumps(result, indent=2))`

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold mb-4">API Programática</h2>
        <p className="text-lg text-muted-foreground">
          Integra el procesamiento OCR en tus aplicaciones usando nuestra API REST
        </p>
      </div>

      <Tabs defaultValue="documentation" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="documentation">
            <FileText className="w-4 h-4 mr-2" />
            Documentación
          </TabsTrigger>
          <TabsTrigger value="examples">
            <Code2 className="w-4 h-4 mr-2" />
            Ejemplos
          </TabsTrigger>
          <TabsTrigger value="test">
            <Play className="w-4 h-4 mr-2" />
            Probar API
          </TabsTrigger>
        </TabsList>

        <TabsContent value="documentation" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Endpoint Principal</CardTitle>
              <CardDescription>Procesa imágenes almacenadas en el servidor</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge variant="default">POST</Badge>
                <code className="bg-muted px-2 py-1 rounded text-sm">/api/process-image-programmatic</code>
                <Button size="sm" variant="outline" onClick={() => copyToClipboard("/api/process-image-programmatic")}>
                  <Copy className="w-3 h-3" />
                </Button>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Parámetros del Request (JSON)</h4>
                  <div className="bg-muted p-4 rounded-lg">
                    <pre className="text-sm">
                      {`{
  "imagePath": "/uploads/imagen.jpg",     // Ruta de la imagen en el servidor
  "documentType": "id_document",          // Tipo de documento
  "templateId": "template_id"             // ID de plantilla (opcional)
}`}
                    </pre>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">Tipos de Documento Disponibles</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <Badge variant="outline">general</Badge>
                    <Badge variant="outline">invoice</Badge>
                    <Badge variant="outline">receipt</Badge>
                    <Badge variant="outline">id_document</Badge>
                    <Badge variant="outline">automotive_title</Badge>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">Respuesta (JSON)</h4>
                  <div className="bg-muted p-4 rounded-lg">
                    <pre className="text-sm">
                      {`{
  "success": true,
  "extractedData": {
    "apellido": "GARCÍA",
    "nombre": "JUAN CARLOS",
    "documento": "12.345.678",
    // ... más campos según la plantilla
  },
  "rawText": "Texto completo extraído...",
  "confidence": 0.95,
  "processingTime": 2.3,
  "templateUsed": "dni_frente",
  "documentType": "id_document"
}`}
                    </pre>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Gestión de Imágenes</CardTitle>
              <CardDescription>Cómo subir y organizar imágenes para procesamiento</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Subir Imagen</h4>
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="default">POST</Badge>
                  <code className="bg-muted px-2 py-1 rounded text-sm">/api/upload-image</code>
                </div>
                <p className="text-sm text-muted-foreground">
                  Sube una imagen al servidor y obtén la ruta para usar en el procesamiento.
                </p>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Estructura de Carpetas</h4>
                <div className="bg-muted p-4 rounded-lg">
                  <pre className="text-sm">
                    {`/public/uploads/
  ├── general/          # Documentos generales
  ├── invoices/         # Facturas
  ├── receipts/         # Recibos
  ├── id_documents/     # Documentos de identidad
  └── automotive/       # Títulos automotor`}
                  </pre>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="examples" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>cURL</CardTitle>
              <CardDescription>Ejemplo usando cURL desde línea de comandos</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-muted p-4 rounded-lg relative">
                <Button
                  size="sm"
                  variant="outline"
                  className="absolute top-2 right-2 bg-transparent"
                  onClick={() => copyToClipboard(curlExample)}
                >
                  <Copy className="w-3 h-3" />
                </Button>
                <pre className="text-sm pr-12">
                  <code>{curlExample}</code>
                </pre>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>JavaScript / Node.js</CardTitle>
              <CardDescription>Ejemplo usando fetch API</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-muted p-4 rounded-lg relative">
                <Button
                  size="sm"
                  variant="outline"
                  className="absolute top-2 right-2 bg-transparent"
                  onClick={() => copyToClipboard(jsExample)}
                >
                  <Copy className="w-3 h-3" />
                </Button>
                <pre className="text-sm pr-12">
                  <code>{jsExample}</code>
                </pre>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Python</CardTitle>
              <CardDescription>Ejemplo usando requests</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-muted p-4 rounded-lg relative">
                <Button
                  size="sm"
                  variant="outline"
                  className="absolute top-2 right-2 bg-transparent"
                  onClick={() => copyToClipboard(pythonExample)}
                >
                  <Copy className="w-3 h-3" />
                </Button>
                <pre className="text-sm pr-12">
                  <code>{pythonExample}</code>
                </pre>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="test" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Probar API</CardTitle>
              <CardDescription>Prueba el endpoint directamente desde aquí</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="imagePath">Ruta de la Imagen</Label>
                  <Input
                    id="imagePath"
                    value={testImagePath}
                    onChange={(e) => setTestImagePath(e.target.value)}
                    placeholder="/uploads/documento.jpg"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="documentType">Tipo de Documento</Label>
                  <select
                    id="documentType"
                    value={testDocumentType}
                    onChange={(e) => setTestDocumentType(e.target.value)}
                    className="w-full px-3 py-2 border border-input bg-background rounded-md"
                  >
                    <option value="general">General</option>
                    <option value="invoice">Factura</option>
                    <option value="receipt">Recibo</option>
                    <option value="id_document">Documento de Identidad</option>
                    <option value="automotive_title">Título Automotor</option>
                  </select>
                </div>

                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="templateId">ID de Plantilla (Opcional)</Label>
                  <Input
                    id="templateId"
                    value={testTemplateId}
                    onChange={(e) => setTestTemplateId(e.target.value)}
                    placeholder="dni_frente_template"
                  />
                </div>
              </div>

              <Button onClick={testApiEndpoint} disabled={isTestingApi} className="w-full">
                <Play className="w-4 h-4 mr-2" />
                {isTestingApi ? "Procesando..." : "Probar API"}
              </Button>

              {testResponse && (
                <div className="space-y-2">
                  <Label>Respuesta</Label>
                  <Textarea value={testResponse} readOnly className="min-h-[300px] font-mono text-sm" />
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
