// src/utils/python-executor.ts

import { Notice, App } from "obsidian";
import { exec } from "child_process";
import { promisify } from "util";

const execPromise = promisify(exec);

export interface AnalyzerOptions {
  vaultPath: string;
  scriptPath: string;
  singleNote?: string;
  minScore: number;
  maxSuggestions: number;
  force: boolean;
  verbose?: boolean;
}

export class PythonExecutor {
  private app: App;

  constructor(app: App) {
    this.app = app;
  }

  /**
   * Calcula el path al script analyzer.py dentro del plugin
   */
  getScriptPath(vaultPath: string): string {
    // Path al directorio del plugin dentro del vault actual
    const pluginDir = vaultPath + "/.obsidian/plugins/knowledge-organizer";
    // Path al script Python dentro del plugin
    const scriptPath = pluginDir + "/analyzer/analyzer.py";
    return scriptPath;
  }

  /**
   * Ejecuta el script analyzer.py con los parámetros configurados
   */
  async runAnalyzer(
    options: AnalyzerOptions,
  ): Promise<{ success: boolean; output: string }> {
    const {
      vaultPath,
      scriptPath,
      singleNote,
      minScore,
      maxSuggestions,
      force,
      verbose,
    } = options;

    // Validar que existe el script
    if (!scriptPath || scriptPath.trim() === "") {
      new Notice("⚠️ No se pudo encontrar el script Python");
      return { success: false, output: "Script path not found" };
    }

    // Calcular path al Python del virtual environment
    const analyzerDir = scriptPath.substring(0, scriptPath.lastIndexOf("/"));
    const venvPython = analyzerDir + "/.venv/bin/python";

    // Construir comando usando el Python del venv
    const args = [
      venvPython,
      `"${scriptPath}"`,
      "--vault",
      `"${vaultPath}"`,
      "--min-score",
      String(minScore),
      "--max-suggestions",
      String(maxSuggestions),
    ];

    if (singleNote) {
      args.push("--single-note", `"${singleNote}"`);
    }

    if (force) {
      args.push("--force");
    }

    if (verbose) {
      args.push("--verbose");
    }

    const command = args.join(" ");

    console.log("Ejecutando:", command);

    try {
      const { stdout, stderr } = await execPromise(command, {
        maxBuffer: 1024 * 1024 * 10, // 10MB buffer para outputs grandes
      });

      if (stderr && !stderr.includes("INFO") && !stderr.includes("DEBUG")) {
        console.error("Python stderr:", stderr);
        // No retornar error si solo son warnings de logging
        if (stderr.includes("ERROR") || stderr.includes("CRITICAL")) {
          return { success: false, output: stderr };
        }
      }

      console.log("Python output:", stdout);
      return { success: true, output: stdout };
    } catch (error: any) {
      console.error("Error ejecutando Python:", error);

      // Extraer mensaje útil del error
      let errorMsg = "Error desconocido";
      if (error.message) {
        errorMsg = error.message;
      }
      if (error.stderr) {
        errorMsg = error.stderr;
      }

      return { success: false, output: errorMsg };
    }
  }

  /**
   * Obtiene el path relativo de una nota desde el vault
   */
  getRelativePath(vaultPath: string, notePath: string): string {
    // Remover el path del vault del path completo
    let relativePath = notePath;

    // Si el path incluye el vaultPath, removerlo
    if (notePath.startsWith(vaultPath)) {
      relativePath = notePath.substring(vaultPath.length);
    }

    // Remover slash inicial si existe
    if (relativePath.startsWith("/")) {
      relativePath = relativePath.substring(1);
    }

    return relativePath;
  }
}
