"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { FileText, Receipt, CreditCard, File } from "lucide-react"

interface DocumentTypeSelectorProps {
  selectedType: string
  onTypeChange: (type: string) => void
}

const documentTypes = [
  {
    id: "general",
    name: "Documento General",
    description: "Texto general sin estructura específica",
    icon: File,
  },
  {
    id: "invoice",
    name: "Factura",
    description: "Facturas con datos estructurados",
    icon: FileText,
  },
  {
    id: "receipt",
    name: "Recibo",
    description: "Recibos de compra y tickets",
    icon: Receipt,
  },
  {
    id: "id_document",
    name: "Documento de Identidad",
    description: "DNI, pasaportes, licencias",
    icon: CreditCard,
  },
  {
    id: "automotive_title",
    name: "Título Automotor",
    description: "Títulos de propiedad de vehículos",
    icon: CreditCard,
  },
]

export function DocumentTypeSelector({ selectedType, onTypeChange }: DocumentTypeSelectorProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tipo de Documento</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {documentTypes.map((type) => {
          const Icon = type.icon
          return (
            <Button
              key={type.id}
              variant={selectedType === type.id ? "default" : "outline"}
              className="w-full justify-start h-auto p-3"
              onClick={() => onTypeChange(type.id)}
            >
              <Icon className="w-4 h-4 mr-3 flex-shrink-0" />
              <div className="text-left">
                <div className="font-medium">{type.name}</div>
                <div className="text-xs text-muted-foreground">{type.description}</div>
              </div>
            </Button>
          )
        })}
      </CardContent>
    </Card>
  )
}
