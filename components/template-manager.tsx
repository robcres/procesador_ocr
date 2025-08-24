"use client"

import { SelectItem } from "@/components/ui/select"

import { SelectContent } from "@/components/ui/select"

import { SelectValue } from "@/components/ui/select"

import { SelectTrigger } from "@/components/ui/select"

import { Select } from "@/components/ui/select"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Plus, Trash2, Edit, Save, Upload } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

export interface TemplateField {
  id: string
  label: string
  description: string
  required: boolean
}

export interface Template {
  id: string
  name: string
  description: string
  documentType: string
  fields: TemplateField[]
  createdAt: Date
  updatedAt: Date
}

interface TemplateManagerProps {
  templates: Template[]
  onTemplatesChange: (templates: Template[]) => void
  selectedTemplate?: string
  onTemplateSelect: (templateId: string) => void
  selectedDocumentType: string
}

const documentTypes = [
  { id: "general", name: "Documento General" },
  { id: "invoice", name: "Factura" },
  { id: "receipt", name: "Recibo" },
  { id: "id_document", name: "Documento de Identidad" },
  { id: "automotive_title", name: "Título Automotor" },
]

export function TemplateManager({
  templates,
  onTemplatesChange,
  selectedTemplate,
  onTemplateSelect,
  selectedDocumentType,
}: TemplateManagerProps) {
  const [isCreating, setIsCreating] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null)
  const [newTemplate, setNewTemplate] = useState<Partial<Template>>({
    name: "",
    description: "",
    documentType: selectedDocumentType,
    fields: [],
  })
  const [newField, setNewField] = useState<Partial<TemplateField>>({
    label: "",
    description: "",
    required: false,
  })
  const [importingTemplate, setImportingTemplate] = useState(false)
  const [importData, setImportData] = useState({
    name: "",
    description: "",
    documentType: selectedDocumentType,
  })

  useEffect(() => {
    const migrateExistingTemplates = () => {
      const hasTemplatesWithoutDocType = templates.some((template) => !template.documentType)

      if (hasTemplatesWithoutDocType) {
        const migratedTemplates = templates.map((template) => {
          if (!template.documentType) {
            // Assign document type based on template name
            let documentType = "general"
            if (template.name.toLowerCase().includes("dni") || template.name.toLowerCase().includes("identidad")) {
              documentType = "id_document"
            } else if (template.name.toLowerCase().includes("factura")) {
              documentType = "invoice"
            } else if (template.name.toLowerCase().includes("recibo")) {
              documentType = "receipt"
            } else if (
              template.name.toLowerCase().includes("titulo") ||
              template.name.toLowerCase().includes("automotor")
            ) {
              documentType = "automotive_title"
            }

            return {
              ...template,
              documentType,
              updatedAt: new Date(),
            }
          }
          return template
        })

        onTemplatesChange(migratedTemplates)
      }
    }

    migrateExistingTemplates()
  }, [templates, onTemplatesChange])

  const addField = () => {
    if (!newField.label || !newField.description) return

    const field: TemplateField = {
      id: Date.now().toString(),
      label: newField.label,
      description: newField.description,
      required: newField.required || false,
    }

    if (editingTemplate) {
      setEditingTemplate({
        ...editingTemplate,
        fields: [...editingTemplate.fields, field],
      })
    } else {
      setNewTemplate({
        ...newTemplate,
        fields: [...(newTemplate.fields || []), field],
      })
    }

    setNewField({ label: "", description: "", required: false })
  }

  const removeField = (fieldId: string) => {
    if (editingTemplate) {
      setEditingTemplate({
        ...editingTemplate,
        fields: editingTemplate.fields.filter((f) => f.id !== fieldId),
      })
    } else {
      setNewTemplate({
        ...newTemplate,
        fields: (newTemplate.fields || []).filter((f) => f.id !== fieldId),
      })
    }
  }

  const saveTemplate = () => {
    if (!newTemplate.name || !newTemplate.fields?.length || !newTemplate.documentType) return

    const template: Template = {
      id: Date.now().toString(),
      name: newTemplate.name,
      description: newTemplate.description || "",
      documentType: newTemplate.documentType,
      fields: newTemplate.fields,
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    onTemplatesChange([...templates, template])
    setNewTemplate({ name: "", description: "", documentType: selectedDocumentType, fields: [] })
    setIsCreating(false)
  }

  const updateTemplate = () => {
    if (!editingTemplate) return

    const updatedTemplates = templates.map((t) =>
      t.id === editingTemplate.id ? { ...editingTemplate, updatedAt: new Date() } : t,
    )

    onTemplatesChange(updatedTemplates)
    setEditingTemplate(null)
  }

  const deleteTemplate = (templateId: string) => {
    onTemplatesChange(templates.filter((t) => t.id !== templateId))
    if (selectedTemplate === templateId) {
      onTemplateSelect("")
    }
  }

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file || !file.name.endsWith(".txt")) {
      alert("Por favor selecciona un archivo .txt válido")
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      const content = e.target?.result as string
      const lines = content.split("\n").filter((line) => line.trim())

      const fields: TemplateField[] = lines
        .map((line, index) => {
          const [label, description] = line.split(",").map((part) => part.trim())

          if (!label || !description) {
            console.warn(`Línea ${index + 1} ignorada: formato incorrecto`)
            return null
          }

          return {
            id: Date.now().toString() + index,
            label,
            description,
            required: false,
          }
        })
        .filter(Boolean) as TemplateField[]

      if (fields.length === 0) {
        alert("No se encontraron campos válidos en el archivo. Asegúrate de usar el formato: label,descripción")
        return
      }

      // Create template with imported fields
      const template: Template = {
        id: Date.now().toString(),
        name: importData.name || `Plantilla Importada ${Date.now()}`,
        description: importData.description || "Plantilla importada desde archivo",
        documentType: importData.documentType,
        fields,
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      onTemplatesChange([...templates, template])
      setImportingTemplate(false)
      setImportData({ name: "", description: "", documentType: selectedDocumentType })

      // Reset file input
      event.target.value = ""
    }

    reader.readAsText(file)
  }

  const filteredTemplates = templates.filter((template) => template.documentType === selectedDocumentType)

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Plantillas Personalizadas</CardTitle>
            <CardDescription>
              Plantillas para{" "}
              {documentTypes.find((dt) => dt.id === selectedDocumentType)?.name || "este tipo de documento"}
            </CardDescription>
          </div>
          <div className="flex gap-2">
            {/* Import Template Dialog */}
            <Dialog open={importingTemplate} onOpenChange={setImportingTemplate}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Upload className="w-4 h-4 mr-2" />
                  Importar
                </Button>
              </DialogTrigger>
              <DialogContent className="w-[90vw] max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Importar Plantilla desde Archivo</DialogTitle>
                  <DialogDescription>
                    Importa una plantilla desde un archivo .txt con formato: label,descripción (una por línea)
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <Label htmlFor="import-name">Nombre de la Plantilla</Label>
                      <Input
                        id="import-name"
                        value={importData.name}
                        onChange={(e) => setImportData({ ...importData, name: e.target.value })}
                        placeholder="ej. Plantilla de Factura"
                      />
                    </div>
                    <div>
                      <Label htmlFor="import-desc">Descripción</Label>
                      <Input
                        id="import-desc"
                        value={importData.description}
                        onChange={(e) => setImportData({ ...importData, description: e.target.value })}
                        placeholder="ej. Para procesar facturas de servicios"
                      />
                    </div>
                    <div>
                      <Label htmlFor="import-doc-type">Tipo de Documento</Label>
                      <Select
                        value={importData.documentType}
                        onValueChange={(value) => setImportData({ ...importData, documentType: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Seleccionar tipo" />
                        </SelectTrigger>
                        <SelectContent>
                          {documentTypes.map((type) => (
                            <SelectItem key={type.id} value={type.id}>
                              {type.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="border rounded-lg p-4">
                    <Label htmlFor="file-import">Seleccionar Archivo .txt</Label>
                    <Input id="file-import" type="file" accept=".txt" onChange={handleFileImport} className="mt-2" />
                    <div className="mt-2 text-sm text-muted-foreground">
                      <p>
                        <strong>Formato esperado:</strong>
                      </p>
                      <p>Nombre del Cliente,El texto que aparece después de "Cliente:" o "Nombre:"</p>
                      <p>Fecha de Factura,La fecha que aparece en la parte superior del documento</p>
                      <p>Total a Pagar,El monto total que aparece al final del documento</p>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setImportingTemplate(false)}>
                      Cancelar
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            {/* Create Template Dialog */}
            <Dialog open={isCreating} onOpenChange={setIsCreating}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  Nueva Plantilla
                </Button>
              </DialogTrigger>
              <DialogContent className="w-[95vw] max-w-none max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Crear Nueva Plantilla</DialogTitle>
                  <DialogDescription>Define los campos que quieres extraer de tus documentos</DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="template-name">Nombre de la Plantilla</Label>
                      <Input
                        id="template-name"
                        value={newTemplate.name || ""}
                        onChange={(e) => setNewTemplate({ ...newTemplate, name: e.target.value })}
                        placeholder="ej. Factura de Servicios"
                      />
                    </div>
                    <div>
                      <Label htmlFor="template-desc">Descripción</Label>
                      <Input
                        id="template-desc"
                        value={newTemplate.description || ""}
                        onChange={(e) => setNewTemplate({ ...newTemplate, description: e.target.value })}
                        placeholder="ej. Para facturas de servicios públicos"
                      />
                    </div>
                    <div>
                      <Label htmlFor="template-doc-type">Tipo de Documento</Label>
                      <Select
                        value={newTemplate.documentType || selectedDocumentType}
                        onValueChange={(value) => setNewTemplate({ ...newTemplate, documentType: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Seleccionar tipo" />
                        </SelectTrigger>
                        <SelectContent>
                          {documentTypes.map((type) => (
                            <SelectItem key={type.id} value={type.id}>
                              {type.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="border rounded-lg p-4">
                    <h4 className="font-medium mb-3">Agregar Campo</h4>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-3">
                      <div>
                        <Label htmlFor="field-label">Etiqueta del Campo</Label>
                        <Input
                          id="field-label"
                          value={newField.label || ""}
                          onChange={(e) => setNewField({ ...newField, label: e.target.value })}
                          placeholder="ej. Nombre del Cliente"
                        />
                      </div>
                      <div>
                        <Label htmlFor="field-desc">Descripción para la IA</Label>
                        <Textarea
                          id="field-desc"
                          value={newField.description || ""}
                          onChange={(e) => setNewField({ ...newField, description: e.target.value })}
                          placeholder="ej. El texto que aparece después de 'Cliente:' o 'Nombre:'"
                          rows={3}
                          className="resize-none"
                        />
                      </div>
                    </div>
                    <Button onClick={addField} size="sm">
                      <Plus className="w-4 h-4 mr-1" />
                      Agregar Campo
                    </Button>
                  </div>

                  {newTemplate.fields && newTemplate.fields.length > 0 && (
                    <div>
                      <h4 className="font-medium mb-2">Campos Definidos</h4>
                      <div className="space-y-2">
                        {newTemplate.fields.map((field) => (
                          <div key={field.id} className="flex items-center justify-between p-3 border rounded">
                            <div>
                              <div className="font-medium">{field.label}</div>
                              <div className="text-sm text-muted-foreground">{field.description}</div>
                            </div>
                            <Button variant="ghost" size="sm" onClick={() => removeField(field.id)}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setIsCreating(false)}>
                      Cancelar
                    </Button>
                    <Button
                      onClick={saveTemplate}
                      disabled={!newTemplate.name || !newTemplate.fields?.length || !newTemplate.documentType}
                    >
                      <Save className="w-4 h-4 mr-2" />
                      Guardar Plantilla
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {filteredTemplates.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No hay plantillas para este tipo de documento. Crea tu primera plantilla para comenzar.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTemplates.map((template) => (
              <div
                key={template.id}
                className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                  selectedTemplate === template.id ? "border-primary bg-primary/5" : "hover:bg-muted/50"
                }`}
                onClick={() => onTemplateSelect(template.id)}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium">{template.name}</h4>
                      <Badge variant="secondary">{template.fields.length} campos</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">{template.description}</p>
                    <div className="flex flex-wrap gap-1">
                      {template.fields.slice(0, 3).map((field) => (
                        <Badge key={field.id} variant="outline" className="text-xs">
                          {field.label}
                        </Badge>
                      ))}
                      {template.fields.length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{template.fields.length - 3} más
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        setEditingTemplate(template)
                      }}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        deleteTemplate(template.id)
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Edit Template Dialog */}
        <Dialog open={!!editingTemplate} onOpenChange={() => setEditingTemplate(null)}>
          <DialogContent className="w-[95vw] max-w-none max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Editar Plantilla</DialogTitle>
              <DialogDescription>Modifica los campos de tu plantilla</DialogDescription>
            </DialogHeader>

            {editingTemplate && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="edit-template-name">Nombre de la Plantilla</Label>
                    <Input
                      id="edit-template-name"
                      value={editingTemplate.name}
                      onChange={(e) => setEditingTemplate({ ...editingTemplate, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-template-desc">Descripción</Label>
                    <Input
                      id="edit-template-desc"
                      value={editingTemplate.description}
                      onChange={(e) => setEditingTemplate({ ...editingTemplate, description: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-template-doc-type">Tipo de Documento</Label>
                    <Select
                      value={editingTemplate.documentType}
                      onValueChange={(value) => setEditingTemplate({ ...editingTemplate, documentType: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar tipo" />
                      </SelectTrigger>
                      <SelectContent>
                        {documentTypes.map((type) => (
                          <SelectItem key={type.id} value={type.id}>
                            {type.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="border rounded-lg p-4">
                  <h4 className="font-medium mb-3">Agregar Campo</h4>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-3">
                    <div>
                      <Label htmlFor="edit-field-label">Etiqueta del Campo</Label>
                      <Input
                        id="edit-field-label"
                        value={newField.label || ""}
                        onChange={(e) => setNewField({ ...newField, label: e.target.value })}
                        placeholder="ej. Nombre del Cliente"
                      />
                    </div>
                    <div>
                      <Label htmlFor="edit-field-desc">Descripción para la IA</Label>
                      <Textarea
                        id="edit-field-desc"
                        value={newField.description || ""}
                        onChange={(e) => setNewField({ ...newField, description: e.target.value })}
                        placeholder="ej. El texto que aparece después de 'Cliente:' o 'Nombre:'"
                        rows={3}
                        className="resize-none"
                      />
                    </div>
                  </div>
                  <Button onClick={addField} size="sm">
                    <Plus className="w-4 h-4 mr-1" />
                    Agregar Campo
                  </Button>
                </div>

                {editingTemplate.fields.length > 0 && (
                  <div>
                    <h4 className="font-medium mb-2">Campos Definidos</h4>
                    <div className="space-y-2">
                      {editingTemplate.fields.map((field) => (
                        <div key={field.id} className="flex items-center justify-between p-3 border rounded">
                          <div>
                            <div className="font-medium">{field.label}</div>
                            <div className="text-sm text-muted-foreground">{field.description}</div>
                          </div>
                          <Button variant="ghost" size="sm" onClick={() => removeField(field.id)}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setEditingTemplate(null)}>
                    Cancelar
                  </Button>
                  <Button onClick={updateTemplate}>
                    <Save className="w-4 h-4 mr-2" />
                    Actualizar Plantilla
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  )
}
