"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { CheckCircle, XCircle, Clock, ChevronDown, Copy, Download } from "lucide-react"
import type { ProcessingResult } from "@/app/page"
import { useState } from "react"

interface ProcessingResultsProps {
  results: ProcessingResult[]
}

export function ProcessingResults({ results }: ProcessingResultsProps) {
  const [openResults, setOpenResults] = useState<Set<string>>(new Set())

  const toggleResult = (id: string) => {
    const newOpen = new Set(openResults)
    if (newOpen.has(id)) {
      newOpen.delete(id)
    } else {
      newOpen.add(id)
    }
    setOpenResults(newOpen)
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const downloadResult = (result: ProcessingResult) => {
    const dataStr = JSON.stringify(result.extractedData, null, 2)
    const dataUri = "data:application/json;charset=utf-8," + encodeURIComponent(dataStr)

    const linkElement = document.createElement("a")
    linkElement.setAttribute("href", dataUri)
    linkElement.setAttribute("download", `${result.filename}-${result.provider}.json`)
    linkElement.click()
  }

  if (results.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Clock className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-lg font-medium">No hay resultados aún</p>
          <p className="text-sm text-muted-foreground">Sube una imagen para comenzar</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {results.map((result) => (
        <Card key={result.id}>
          <Collapsible>
            <CollapsibleTrigger asChild>
              <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {result.status === "completed" && <CheckCircle className="h-5 w-5 text-green-500" />}
                    {result.status === "error" && <XCircle className="h-5 w-5 text-red-500" />}
                    {result.status === "processing" && <Clock className="h-5 w-5 text-yellow-500 animate-pulse" />}

                    <div>
                      <CardTitle className="text-base">{result.filename}</CardTitle>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline">{result.provider}</Badge>
                        <Badge variant="secondary">{result.documentType}</Badge>
                        <span className="text-xs text-muted-foreground">{result.timestamp.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {result.confidence && (
                      <Badge variant="outline">{Math.round(result.confidence * 100)}% confianza</Badge>
                    )}
                    {result.processingTime && <Badge variant="outline">{result.processingTime}ms</Badge>}
                    <ChevronDown className="h-4 w-4" />
                  </div>
                </div>
              </CardHeader>
            </CollapsibleTrigger>

            <CollapsibleContent>
              <CardContent className="pt-0">
                {result.status === "error" && (
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-4">
                    <p className="text-red-800 dark:text-red-200 font-medium">Error:</p>
                    <p className="text-red-600 dark:text-red-300 text-sm">{result.error}</p>
                  </div>
                )}

                {result.status === "completed" && result.extractedData && (
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => copyToClipboard(JSON.stringify(result.extractedData, null, 2))}
                      >
                        <Copy className="w-4 h-4 mr-1" />
                        Copiar JSON
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => downloadResult(result)}>
                        <Download className="w-4 h-4 mr-1" />
                        Descargar
                      </Button>
                    </div>

                    <div className="bg-muted rounded-lg p-4">
                      <h4 className="font-medium mb-2">Datos Extraídos (JSON):</h4>
                      <pre className="text-sm overflow-x-auto whitespace-pre-wrap">
                        {JSON.stringify(result.extractedData, null, 2)}
                      </pre>
                    </div>

                    {result.rawText && (
                      <div className="bg-muted rounded-lg p-4">
                        <h4 className="font-medium mb-2">Texto Completo:</h4>
                        <p className="text-sm whitespace-pre-wrap">{result.rawText}</p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </CollapsibleContent>
          </Collapsible>
        </Card>
      ))}
    </div>
  )
}
