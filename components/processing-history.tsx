"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { ProcessingResult } from "@/app/page"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts"

interface ProcessingHistoryProps {
  results: ProcessingResult[]
}

export function ProcessingHistory({ results }: ProcessingHistoryProps) {
  const completedResults = results.filter((r) => r.status === "completed")

  // Statistics
  const stats = {
    total: results.length,
    completed: completedResults.length,
    errors: results.filter((r) => r.status === "error").length,
    processing: results.filter((r) => r.status === "processing").length,
  }

  // Provider comparison
  const providerStats = completedResults.reduce(
    (acc, result) => {
      acc[result.provider] = (acc[result.provider] || 0) + 1
      return acc
    },
    {} as Record<string, number>,
  )

  const providerData = Object.entries(providerStats).map(([provider, count]) => ({
    provider,
    count,
  }))

  // Document type distribution
  const documentTypeStats = completedResults.reduce(
    (acc, result) => {
      acc[result.documentType] = (acc[result.documentType] || 0) + 1
      return acc
    },
    {} as Record<string, number>,
  )

  const documentTypeData = Object.entries(documentTypeStats).map(([type, count]) => ({
    type,
    count,
  }))

  const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042"]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">Total Procesados</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="text-2xl font-bold text-green-600">{stats.completed}</div>
            <p className="text-xs text-muted-foreground">Completados</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="text-2xl font-bold text-red-600">{stats.errors}</div>
            <p className="text-xs text-muted-foreground">Errores</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="text-2xl font-bold text-yellow-600">{stats.processing}</div>
            <p className="text-xs text-muted-foreground">Procesando</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Uso por Proveedor</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={providerData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="provider" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tipos de Documento</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={documentTypeData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ type, percent }) => `${type} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {documentTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Historial Reciente</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {results.slice(0, 10).map((result) => (
              <div key={result.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div>
                    <p className="font-medium">{result.filename}</p>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" size="sm">
                        {result.provider}
                      </Badge>
                      <Badge variant="secondary" size="sm">
                        {result.documentType}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{result.timestamp.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
                <Badge
                  variant={
                    result.status === "completed" ? "default" : result.status === "error" ? "destructive" : "secondary"
                  }
                >
                  {result.status}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
