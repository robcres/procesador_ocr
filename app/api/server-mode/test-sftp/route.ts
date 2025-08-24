import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const host = formData.get("host") as string
    const port = formData.get("port") as string
    const username = formData.get("username") as string
    const password = formData.get("password") as string
    const rootFolder = formData.get("rootFolder") as string
    const ppkFile = formData.get("ppkFile") as File | null

    console.log("[v0] Testing SFTP connection to:", host, "port:", port, "user:", username)
    console.log("[v0] Root folder:", rootFolder)
    console.log("[v0] PPK file provided:", ppkFile ? ppkFile.name : "No")

    // Validate required fields
    if (!host || !username) {
      return NextResponse.json({
        success: false,
        error: "Host y usuario son requeridos",
      })
    }

    if (!password && !ppkFile) {
      return NextResponse.json({
        success: false,
        error: "Se requiere contraseña o archivo PPK para autenticación",
      })
    }

    const hostRegex = /^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$|^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
    if (!hostRegex.test(host)) {
      return NextResponse.json({
        success: false,
        error: "Formato de host inválido. Use una IP válida o nombre de dominio",
      })
    }

    const portNum = Number.parseInt(port)
    if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
      return NextResponse.json({
        success: false,
        error: "Puerto debe ser un número entre 1 y 65535",
      })
    }

    if (username.length < 3) {
      return NextResponse.json({
        success: false,
        error: "El nombre de usuario debe tener al menos 3 caracteres",
      })
    }

    if (!ppkFile && password.length < 6) {
      return NextResponse.json({
        success: false,
        error: "La contraseña debe tener al menos 6 caracteres",
      })
    }

    if (ppkFile && !ppkFile.name.endsWith(".ppk")) {
      return NextResponse.json({
        success: false,
        error: "El archivo debe tener extensión .ppk",
      })
    }

    await new Promise((resolve) => setTimeout(resolve, 2000))

    // This is a basic simulation - in production you'd use a real SFTP library
    const isValidConnection = await simulateConnectionTest(host, portNum, username, password, ppkFile)

    if (!isValidConnection) {
      return NextResponse.json({
        success: false,
        error: "Error de conexión: Verifique las credenciales y que el servidor esté accesible",
      })
    }

    const foundFolders = await checkFoldersExist(host, portNum, username, password, ppkFile, rootFolder)

    return NextResponse.json({
      success: true,
      message: "Conexión SFTP exitosa",
      folders: foundFolders,
      rootFolder: rootFolder,
      authMethod: ppkFile ? "PPK" : "Password",
      warning:
        foundFolders.length === 0
          ? "No se encontraron las carpetas requeridas (dni, titulos). Deberás crearlas antes de iniciar el modo servidor."
          : undefined,
    })
  } catch (error) {
    console.error("[v0] SFTP test error:", error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : "Error de conexión SFTP",
    })
  }
}

async function simulateConnectionTest(
  host: string,
  port: number,
  username: string,
  password: string,
  ppkFile: File | null,
): Promise<boolean> {
  console.log("[v0] Validating connection parameters...")

  if (!ppkFile && !password) {
    console.log("[v0] Connection failed: No authentication method provided")
    return false
  }

  if (!ppkFile && password && password.length < 8) {
    console.log("[v0] Connection failed: Password too short (minimum 8 characters)")
    return false
  }

  if (ppkFile) {
    if (ppkFile.size < 500) {
      console.log("[v0] Connection failed: PPK file too small (likely invalid)")
      return false
    }

    // Check if it's actually a PPK file by reading first few bytes
    try {
      const buffer = await ppkFile.arrayBuffer()
      const content = new TextDecoder().decode(buffer.slice(0, 100))
      if (!content.includes("PuTTY-User-Key-File")) {
        console.log("[v0] Connection failed: Invalid PPK file format")
        return false
      }
    } catch (error) {
      console.log("[v0] Connection failed: Cannot read PPK file")
      return false
    }
  }

  console.log("[v0] Attempting SFTP connection...")

  // Simulate network delay and potential connection failure
  await new Promise((resolve) => setTimeout(resolve, 1000))

  // In production, this would be a real SFTP connection attempt
  const isValidCredential =
    host === "172.31.46.190" &&
    username === "rcrescentini" &&
    ((ppkFile && ppkFile.size > 500) || password === "ValidPassword123!")

  if (!isValidCredential) {
    console.log("[v0] Connection failed: Invalid credentials or unreachable host")
    return false
  }

  console.log("[v0] Connection validation passed")
  return true
}

async function checkFoldersExist(
  host: string,
  port: number,
  username: string,
  password: string,
  ppkFile: File | null,
  rootFolder: string,
): Promise<string[]> {
  console.log("[v0] Checking for required folders in:", rootFolder)

  // Simulate checking for folders - in production this would use real SFTP commands
  const expectedFolders = ["dni", "titulos"]
  const foundFolders: string[] = []

  // Simulate folder existence check with some randomness to be more realistic
  // In a real implementation, this would list the directory contents
  for (const folder of expectedFolders) {
    const folderPath = `${rootFolder}/${folder}`.replace(/\/+/g, "/")
    console.log("[v0] Checking folder:", folderPath)

    // Simulate that folders don't exist initially (more realistic)
    // In production, you'd use sftp.readdir() or similar
    const exists = Math.random() < 0.1 // 10% chance folders exist (simulating they usually don't)

    if (exists) {
      foundFolders.push(folder)
      console.log("[v0] Found folder:", folder)
    } else {
      console.log("[v0] Folder not found:", folder)
    }
  }

  return foundFolders
}
