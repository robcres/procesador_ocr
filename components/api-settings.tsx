"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Eye, EyeOff, Key, TestTube, Check } from "lucide-react"

export function ApiSettings() {
  const [showNovitaKey, setShowNovitaKey] = useState(false)
  const [novitaKey, setNovitaKey] = useState("")
  const [testResult, setTestResult] = useState<"success" | "error" | "testing" | null>(null)
  const [saveMessage, setSaveMessage] = useState("")

  useEffect(() => {
    const savedKey = localStorage.getItem("novita_api_key")
    if (savedKey && savedKey.trim() !== "") {
      setNovitaKey(savedKey)
    }
  }, [])

  const testApiKey = async () => {
    setTestResult("testing")

    try {
      const response = await fetch("/api/test-connection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: "novita",
          apiKey: novitaKey,
        }),
      })

      if (response.ok) {
        setTestResult("success")
      } else {
        setTestResult("error")
      }
    } catch (error) {
      setTestResult("error")
    }
  }

  const saveSettings = async () => {
    if (novitaKey.trim() === "" || novitaKey.includes("Ingresa tu clave") || novitaKey.includes("Por favor")) {
      setSaveMessage("❌ Error: Por favor ingresa una clave API válida, no el texto de ejemplo.")
      setTimeout(() => setSaveMessage(""), 5000)
      return
    }

    localStorage.setItem("novita_api_key", novitaKey)
    setSaveMessage(
      "✓ Configuración guardada correctamente. La clave API de Novita ha sido almacenada para su uso posterior.",
    )

    // Clear message after 3 seconds
    setTimeout(() => setSaveMessage(""), 3000)
  }

  return (
    <div className="space-y-6">
      <Alert>
        <Key className="h-4 w-4" />
        <AlertDescription>
          Configura tu clave API de Novita para usar el servicio de OCR. La clave se almacena localmente en tu
          navegador.
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Novita AI API
            {testResult === "success" && <Badge variant="default">Conectado</Badge>}
            {testResult === "error" && <Badge variant="destructive">Error</Badge>}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="novita-key">Clave API</Label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Input
                  id="novita-key"
                  type={showNovitaKey ? "text" : "password"}
                  value={novitaKey}
                  onChange={(e) => setNovitaKey(e.target.value)}
                  placeholder="Ingresa tu clave API de Novita"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3"
                  onClick={() => setShowNovitaKey(!showNovitaKey)}
                >
                  {showNovitaKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              <Button onClick={testApiKey} disabled={!novitaKey || testResult === "testing"} variant="outline">
                <TestTube className="h-4 w-4 mr-2" />
                {testResult === "testing" ? "Probando..." : "Probar"}
              </Button>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Obtén tu clave API en{" "}
            <a href="https://novita.ai/" target="_blank" rel="noopener noreferrer" className="underline">
              novita.ai
            </a>
          </p>
        </CardContent>
      </Card>

      {saveMessage && (
        <Alert className="border-green-200 bg-green-50">
          <Check className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">{saveMessage}</AlertDescription>
        </Alert>
      )}

      <Button onClick={saveSettings} className="w-full">
        Guardar Configuración
      </Button>
    </div>
  )
}
