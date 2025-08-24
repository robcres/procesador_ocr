"use client"

import type React from "react"

import { useCallback, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Upload, ImageIcon, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface ImageUploaderProps {
  onImageSelect: (file: File) => void
  isProcessing: boolean
}

export function ImageUploader({ onImageSelect, isProcessing }: ImageUploaderProps) {
  const [preview, setPreview] = useState<string | null>(null)
  const [isDragActive, setIsDragActive] = useState(false)

  const handleDragEnter = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      if (!isProcessing) {
        setIsDragActive(true)
      }
    },
    [isProcessing],
  )

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragActive(false)
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragActive(false)

      if (isProcessing) return

      const files = Array.from(e.dataTransfer.files)
      const imageFile = files.find((file) => file.type.startsWith("image/"))

      if (imageFile) {
        processFile(imageFile)
      }
    },
    [isProcessing],
  )

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && file.type.startsWith("image/")) {
      processFile(file)
    }
  }, [])

  const processFile = useCallback(
    (file: File) => {
      // Create preview
      const reader = new FileReader()
      reader.onload = () => setPreview(reader.result as string)
      reader.readAsDataURL(file)

      // Process file
      onImageSelect(file)
    },
    [onImageSelect],
  )

  return (
    <div className="space-y-4">
      <Card
        className={cn(
          "border-2 border-dashed cursor-pointer transition-colors",
          isDragActive && "border-primary bg-primary/5",
          isProcessing && "cursor-not-allowed opacity-50",
        )}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <CardContent className="flex flex-col items-center justify-center py-12">
          <input
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            disabled={isProcessing}
            className="hidden"
            id="image-upload"
          />

          {isProcessing ? (
            <>
              <Loader2 className="h-12 w-12 text-primary animate-spin mb-4" />
              <p className="text-lg font-medium">Procesando imagen...</p>
              <p className="text-sm text-muted-foreground">Esto puede tomar unos segundos</p>
            </>
          ) : (
            <>
              <Upload className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-lg font-medium mb-2">
                {isDragActive ? "Suelta la imagen aquí" : "Arrastra una imagen aquí"}
              </p>
              <p className="text-sm text-muted-foreground mb-4">o haz clic para seleccionar un archivo</p>
              <Button variant="outline" asChild>
                <label htmlFor="image-upload" className="cursor-pointer">
                  <ImageIcon className="w-4 h-4 mr-2" />
                  Seleccionar Imagen
                </label>
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      {preview && (
        <Card>
          <CardContent className="p-4">
            <h3 className="font-medium mb-2">Vista Previa</h3>
            <img
              src={preview || "/placeholder.svg"}
              alt="Preview"
              className="max-w-full h-auto max-h-64 rounded-lg border"
            />
          </CardContent>
        </Card>
      )}
    </div>
  )
}
