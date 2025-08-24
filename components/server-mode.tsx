"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Checkbox } from "@/components/ui/checkbox"
import { Database, FolderOpen, Play, Square, CheckCircle, XCircle, Clock, AlertTriangle, Settings } from "lucide-react"

interface ServerConfig {
  localRootFolder: string
  mysqlHost: string
  mysqlPort: string
  mysqlDatabase: string
  mysqlUsername: string
  mysqlPassword: string
  documentTypes: string[]
  pollInterval: number
}

interface ProcessingStats {
  totalProcessed: number
  successCount: number
  errorCount: number
  lastProcessed: Date | null
  isRunning: boolean
}

export function ServerMode() {
  const [isServerMode, setIsServerMode] = useState(false)
  const [config, setConfig] = useState<ServerConfig>({
    localRootFolder: "/var/ocr/documents",
    mysqlHost: "",
    mysqlPort: "3306",
    mysqlDatabase: "",
    mysqlUsername: "",
    mysqlPassword: "",
    documentTypes: [],
    pollInterval: 30,
  })
  const [stats, setStats] = useState<ProcessingStats>({
    totalProcessed: 0,
    successCount: 0,
    errorCount: 0,
    lastProcessed: null,
    isRunning: false,
  })
  const [connectionStatus, setConnectionStatus] = useState({
    folder: "disconnected",
    mysql: "disconnected",
  })

  useEffect(() => {
    const savedConfig = localStorage.getItem("server-mode-config")
    if (savedConfig) {
      try {
        const parsedConfig = JSON.parse(savedConfig)
        setConfig((prev) => ({
          ...prev,
          ...parsedConfig,
        }))
      } catch (error) {
        console.error("Error loading server config:", error)
      }
    }

    const savedServerMode = localStorage.getItem("server-mode-enabled")
    if (savedServerMode === "true") {
      setIsServerMode(true)
      startServerMode()
    }
  }, [])

  const saveConfig = () => {
    localStorage.setItem("server-mode-config", JSON.stringify(config))
    localStorage.setItem("server-mode-enabled", isServerMode.toString())
    alert("Configuración guardada correctamente")
  }

  const testConnections = async () => {
    try {
      const response = await fetch("/api/server-mode/test-connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      })

      const result = await response.json()
      setConnectionStatus(result)
    } catch (error) {
      console.error("Error testing connections:", error)
      setConnectionStatus({ folder: "error", mysql: "error" })
    }
  }

  const startServerMode = async () => {
    try {
      const response = await fetch("/api/server-mode/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      })

      if (response.ok) {
        setStats((prev) => ({ ...prev, isRunning: true }))
        setIsServerMode(true)
        localStorage.setItem("server-mode-enabled", "true")
      }
    } catch (error) {
      console.error("Error starting server mode:", error)
    }
  }

  const stopServerMode = async () => {
    try {
      await fetch("/api/server-mode/stop", { method: "POST" })
      setStats((prev) => ({ ...prev, isRunning: false }))
      setIsServerMode(false)
      localStorage.setItem("server-mode-enabled", "false")
    } catch (error) {
      console.error("Error stopping server mode:", error)
    }
  }

  const handleDocumentTypeChange = (docType: string, checked: boolean) => {
    setConfig((prev) => ({
      ...prev,
      documentTypes: checked ? [...prev.documentTypes, docType] : prev.documentTypes.filter((t) => t !== docType),
    }))
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "connected":
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case "error":
        return <XCircle className="w-4 h-4 text-red-500" />
      default:
        return <Clock className="w-4 h-4 text-gray-400" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "connected":
        return "bg-green-100 text-green-800"
      case "error":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">Modo Servidor</h2>
          <p className="text-muted-foreground">
            Procesamiento automático de imágenes desde carpetas locales con almacenamiento en MySQL
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <Badge variant={stats.isRunning ? "default" : "secondary"}>{stats.isRunning ? "Activo" : "Inactivo"}</Badge>
          <div className="flex items-center space-x-2">
            <Switch
              checked={isServerMode}
              onCheckedChange={isServerMode ? stopServerMode : startServerMode}
              disabled={!config.localRootFolder || !config.mysqlHost}
            />
            <Label>Activar Modo Servidor</Label>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground">Procesados</p>
                <p className="text-2xl font-bold">{stats.totalProcessed}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground">Exitosos</p>
                <p className="text-2xl font-bold text-green-600">{stats.successCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <XCircle className="w-5 h-5 text-red-500" />
              <div>
                <p className="text-sm text-muted-foreground">Errores</p>
                <p className="text-2xl font-bold text-red-600">{stats.errorCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Clock className="w-5 h-5 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground">Último Proceso</p>
                <p className="text-sm font-medium">
                  {stats.lastProcessed ? stats.lastProcessed.toLocaleString() : "Nunca"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <FolderOpen className="w-5 h-5" />
              <span>Configuración de Carpetas</span>
              {getStatusIcon(connectionStatus.folder)}
            </CardTitle>
            <CardDescription>
              Carpeta local del servidor donde se encuentran las imágenes organizadas por tipo
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="localRootFolder">Carpeta Raíz Local</Label>
              <Input
                id="localRootFolder"
                value={config.localRootFolder}
                onChange={(e) => setConfig((prev) => ({ ...prev, localRootFolder: e.target.value }))}
                placeholder="/var/ocr/documents"
              />
              <p className="text-sm text-muted-foreground mt-1">
                Ruta absoluta en el servidor donde se encuentran las subcarpetas con las imágenes
              </p>
            </div>

            <Badge className={getStatusColor(connectionStatus.folder)}>
              {connectionStatus.folder === "connected"
                ? "Carpeta accesible"
                : connectionStatus.folder === "error"
                  ? "Carpeta no encontrada"
                  : "No verificado"}
            </Badge>

            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <strong>Estructura de carpetas requerida:</strong>
                <br />• <strong>Para DNI:</strong> <code>{config.localRootFolder}/dni/</code>
                <br />• <strong>Para Títulos:</strong> <code>{config.localRootFolder}/titulos/</code>
                <br />
                <br />
                <strong>Nombres de archivo esperados:</strong>
                <br />• DNI: <code>dni_123456_frente.jpg</code>, <code>dni_123456_dorso.jpg</code>
                <br />• Títulos: <code>titulo_123456_original.jpg</code>, <code>titulo_123456_copia.pdf</code>
                <br />
                <br />
                <em>Donde 123456 es el número de operación de 6 dígitos</em>
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Database className="w-5 h-5" />
              <span>Configuración MySQL</span>
              {getStatusIcon(connectionStatus.mysql)}
            </CardTitle>
            <CardDescription>Base de datos donde se almacenarán los resultados del procesamiento</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="mysqlHost">Host</Label>
                <Input
                  id="mysqlHost"
                  value={config.mysqlHost}
                  onChange={(e) => setConfig((prev) => ({ ...prev, mysqlHost: e.target.value }))}
                  placeholder="localhost"
                />
              </div>
              <div>
                <Label htmlFor="mysqlPort">Puerto</Label>
                <Input
                  id="mysqlPort"
                  value={config.mysqlPort}
                  onChange={(e) => setConfig((prev) => ({ ...prev, mysqlPort: e.target.value }))}
                  placeholder="3306"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="mysqlDatabase">Base de Datos</Label>
              <Input
                id="mysqlDatabase"
                value={config.mysqlDatabase}
                onChange={(e) => setConfig((prev) => ({ ...prev, mysqlDatabase: e.target.value }))}
                placeholder="ocr_database"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="mysqlUsername">Usuario</Label>
                <Input
                  id="mysqlUsername"
                  value={config.mysqlUsername}
                  onChange={(e) => setConfig((prev) => ({ ...prev, mysqlUsername: e.target.value }))}
                  placeholder="usuario"
                />
              </div>
              <div>
                <Label htmlFor="mysqlPassword">Contraseña</Label>
                <Input
                  id="mysqlPassword"
                  type="password"
                  value={config.mysqlPassword}
                  onChange={(e) => setConfig((prev) => ({ ...prev, mysqlPassword: e.target.value }))}
                  placeholder="contraseña"
                />
              </div>
            </div>
            <Badge className={getStatusColor(connectionStatus.mysql)}>
              {connectionStatus.mysql === "connected"
                ? "Conectado"
                : connectionStatus.mysql === "error"
                  ? "Error de conexión"
                  : "No probado"}
            </Badge>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Settings className="w-5 h-5" />
            <span>Configuración de Procesamiento</span>
          </CardTitle>
          <CardDescription>Selecciona los tipos de documento a procesar automáticamente</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-base font-medium">Tipos de Documento</Label>
            <div className="grid grid-cols-2 gap-4 mt-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="id_document"
                  checked={config.documentTypes.includes("id_document")}
                  onCheckedChange={(checked) => handleDocumentTypeChange("id_document", checked as boolean)}
                />
                <Label htmlFor="id_document">Documentos de Identidad (DNI)</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="automotive_title"
                  checked={config.documentTypes.includes("automotive_title")}
                  onCheckedChange={(checked) => handleDocumentTypeChange("automotive_title", checked as boolean)}
                />
                <Label htmlFor="automotive_title">Títulos Automotor</Label>
              </div>
            </div>
          </div>

          <Separator />

          <div>
            <Label htmlFor="pollInterval">Intervalo de Verificación (segundos)</Label>
            <Input
              id="pollInterval"
              type="number"
              value={config.pollInterval}
              onChange={(e) => setConfig((prev) => ({ ...prev, pollInterval: Number.parseInt(e.target.value) || 30 }))}
              min="10"
              max="3600"
              className="w-32"
            />
            <p className="text-sm text-muted-foreground mt-1">
              Frecuencia con la que se verifican nuevos archivos en las carpetas locales
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="flex space-x-4">
        <Button onClick={saveConfig} variant="outline">
          <Settings className="w-4 h-4 mr-2" />
          Guardar Configuración
        </Button>
        <Button onClick={testConnections} variant="outline">
          <CheckCircle className="w-4 h-4 mr-2" />
          Probar Conexiones
        </Button>
        {stats.isRunning ? (
          <Button onClick={stopServerMode} variant="destructive">
            <Square className="w-4 h-4 mr-2" />
            Detener Servidor
          </Button>
        ) : (
          <Button
            onClick={startServerMode}
            disabled={!config.localRootFolder || !config.mysqlHost || config.documentTypes.length === 0}
          >
            <Play className="w-4 h-4 mr-2" />
            Iniciar Servidor
          </Button>
        )}
      </div>
    </div>
  )
}
