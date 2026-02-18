// src/main.ts

import {
  App,
  Notice,
  Plugin,
  PluginSettingTab,
  Setting,
  TFile,
} from "obsidian";
import { PluginSettings, DEFAULT_SETTINGS } from "./settings";
import { FrontmatterBuilder } from "./formatters/frontmatter-builder";
import {
  parseFrontmatter,
  stringifyWithFrontmatter,
} from "./utils/yaml-handler";
import { PythonExecutor } from "./utils/python-executor";

export default class KnowledgeOrganizerPlugin extends Plugin {
  settings: PluginSettings;
  frontmatterBuilder: FrontmatterBuilder;
  pythonExecutor: PythonExecutor;

  async onload() {
    await this.loadSettings();
    this.frontmatterBuilder = new FrontmatterBuilder(this.settings);
    this.pythonExecutor = new PythonExecutor(this.app);

    // COMANDO 1: Analizar y formatear nota actual (Fase 1)
    this.addCommand({
      id: "analyze-note",
      name: "Analizar nota actual",
      editorCallback: async (editor, view) => {
        const file = view.file;
        if (!file) {
          new Notice("No hay archivo activo");
          return;
        }
        await this.analyzeNote(file);
      },
    });

    // COMANDO 2: Analizar todo el vault (Fase 2)
    this.addCommand({
      id: "analyze-vault",
      name: "Analizar todo el vault",
      callback: async () => {
        await this.analyzeVault();
      },
    });

    // COMANDO 3: Conectar nota actual (Fase 2 - single note)
    this.addCommand({
      id: "connect-note",
      name: "Conectar nota actual",
      editorCallback: async (editor, view) => {
        const file = view.file;
        if (!file) {
          new Notice("No hay archivo activo");
          return;
        }
        await this.connectNote(file);
      },
    });

    // Tab de settings
    this.addSettingTab(new KnowledgeOrganizerSettingTab(this.app, this));

    console.log("Knowledge Organizer cargado");
  }

  onunload() {
    console.log("Knowledge Organizer descargado");
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
    this.frontmatterBuilder = new FrontmatterBuilder(this.settings);
  }

  /**
   * COMANDO 1: Analiza una nota y actualiza sus metadatos ocultos
   */
  async analyzeNote(file: TFile) {
    try {
      const content = await this.app.vault.read(file);
      const { frontmatter, body } = parseFrontmatter(content);

      // Actualizar frontmatter preservando propiedades del usuario
      const updatedFrontmatter = this.frontmatterBuilder.updateFrontmatter(
        frontmatter,
        body,
        file,
      );

      // Reconstruir archivo
      const newContent = stringifyWithFrontmatter(updatedFrontmatter, body);
      await this.app.vault.modify(file, newContent);

      new Notice("✓ Nota analizada");
    } catch (error) {
      console.error("Error analizando nota:", error);
      new Notice("Error al analizar la nota");
    }
  }

  /**
   * COMANDO 2: Analiza todo el vault con Python
   */
  async analyzeVault() {
    const vaultPath = (this.app.vault.adapter as any).basePath;
    const scriptPath = this.pythonExecutor.getScriptPath(vaultPath);

    new Notice("🔍 Analizando vault...");

    const result = await this.pythonExecutor.runAnalyzer({
      vaultPath: vaultPath,
      scriptPath: scriptPath,
      minScore: this.settings.minScore,
      maxSuggestions: this.settings.maxSuggestions,
      force: this.settings.forceRescan,
      verbose: false,
    });

    if (result.success) {
      new Notice("✅ Análisis del vault completado");
      console.log("Resultado del análisis:", result.output);
    } else {
      new Notice("❌ Error al analizar el vault");
      console.error("Error:", result.output);
    }
  }

  /**
   * COMANDO 3: Conecta nota actual con otras similares
   */
  async connectNote(file: TFile) {
    const vaultPath = (this.app.vault.adapter as any).basePath;
    const scriptPath = this.pythonExecutor.getScriptPath(vaultPath);
    const relativePath = this.pythonExecutor.getRelativePath(
      vaultPath,
      file.path,
    );

    new Notice("🔍 Buscando similitudes...");

    const result = await this.pythonExecutor.runAnalyzer({
      vaultPath: vaultPath,
      scriptPath: scriptPath,
      singleNote: relativePath,
      minScore: this.settings.minScore,
      maxSuggestions: this.settings.maxSuggestions,
      force: this.settings.forceRescan,
      verbose: false,
    });

    if (result.success) {
      new Notice("✅ Similitudes encontradas");
      console.log("Resultado:", result.output);

      // Recargar el archivo para ver los cambios
      await this.app.workspace.getActiveFile();
    } else {
      new Notice("❌ Error al buscar similitudes");
      console.error("Error:", result.output);
    }
  }
}

/**
 * Tab de configuración
 */
class KnowledgeOrganizerSettingTab extends PluginSettingTab {
  plugin: KnowledgeOrganizerPlugin;

  constructor(app: App, plugin: KnowledgeOrganizerPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl("h2", { text: "Knowledge Organizer" });

    containerEl.createEl("p", {
      text: "Este plugin analiza tus notas y guarda metadatos en un campo oculto (_ko) sin afectar tus propiedades personalizadas.",
    });

    // === EXTRACCIÓN ===
    containerEl.createEl("h3", { text: "Configuración de Análisis" });

    new Setting(containerEl)
      .setName("Máximo de keywords")
      .setDesc("Número de palabras clave a extraer automáticamente")
      .addText((text) =>
        text
          .setPlaceholder("10")
          .setValue(String(this.plugin.settings.maxKeywords))
          .onChange(async (value) => {
            const num = parseInt(value);
            if (!isNaN(num) && num > 0) {
              this.plugin.settings.maxKeywords = num;
              await this.plugin.saveSettings();
            }
          }),
      );

    new Setting(containerEl)
      .setName("Longitud mínima de palabra")
      .setDesc("Mínimo de caracteres para considerar una palabra como keyword")
      .addText((text) =>
        text
          .setPlaceholder("4")
          .setValue(String(this.plugin.settings.minWordLength))
          .onChange(async (value) => {
            const num = parseInt(value);
            if (!isNaN(num) && num > 0) {
              this.plugin.settings.minWordLength = num;
              await this.plugin.saveSettings();
            }
          }),
      );

    // === ANALIZADOR PYTHON ===
    containerEl.createEl("h3", { text: "Analizador de Similitudes (Python)" });

    containerEl.createEl("p", {
      text: "El script Python se encuentra en: .obsidian/plugins/knowledge-organizer/analyzer/",
      cls: "setting-item-description",
    });

    new Setting(containerEl)
      .setName("Score mínimo")
      .setDesc(
        "Umbral de similitud (0.0 - 1.0). Valores más bajos = más sugerencias",
      )
      .addText((text) =>
        text
          .setPlaceholder("0.12")
          .setValue(String(this.plugin.settings.minScore))
          .onChange(async (value) => {
            const num = parseFloat(value);
            if (!isNaN(num) && num >= 0 && num <= 1) {
              this.plugin.settings.minScore = num;
              await this.plugin.saveSettings();
            }
          }),
      );

    new Setting(containerEl)
      .setName("Máximo de sugerencias")
      .setDesc("Número máximo de notas similares a sugerir por nota")
      .addText((text) =>
        text
          .setPlaceholder("10")
          .setValue(String(this.plugin.settings.maxSuggestions))
          .onChange(async (value) => {
            const num = parseInt(value);
            if (!isNaN(num) && num > 0) {
              this.plugin.settings.maxSuggestions = num;
              await this.plugin.saveSettings();
            }
          }),
      );

    new Setting(containerEl)
      .setName("Forzar re-análisis")
      .setDesc("Ignorar caché y re-analizar todas las notas")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.forceRescan)
          .onChange(async (value) => {
            this.plugin.settings.forceRescan = value;
            await this.plugin.saveSettings();
          }),
      );

    // === FASE 4 (FUTURO) ===
    containerEl.createEl("h3", { text: "Mapas Mentales (Fase 4)" });

    new Setting(containerEl)
      .setName("Directorio de mapas")
      .setDesc("Carpeta donde guardar mapas mentales (.canvas)")
      .addText((text) =>
        text
          .setPlaceholder("Maps")
          .setValue(this.plugin.settings.outputDirectory)
          .onChange(async (value) => {
            this.plugin.settings.outputDirectory = value;
            await this.plugin.saveSettings();
          }),
      );

    // === INFORMACIÓN DE USO ===
    containerEl.createEl("h3", { text: "Cómo usar" });

    const usageDiv = containerEl.createDiv();
    usageDiv.createEl("h4", { text: "Paso 1: Formatear notas" });
    usageDiv.createEl("p", { text: "1. Escribe tu nota normalmente" });
    usageDiv.createEl("p", {
      text: "2. Marca conceptos importantes: ==concepto== o ::concepto::",
    });
    usageDiv.createEl("p", { text: "3. Usa tags: #machinelearning #AI" });
    usageDiv.createEl("p", {
      text: '4. Ejecuta "Analizar nota actual" (Ctrl+P)',
    });

    usageDiv.createEl("h4", { text: "Paso 2: Encontrar similitudes" });
    usageDiv.createEl("p", {
      text: '• "Conectar nota actual" - Analiza solo la nota activa',
    });
    usageDiv.createEl("p", {
      text: '• "Analizar todo el vault" - Analiza todas las notas formateadas',
    });

    usageDiv.createEl("h4", { text: "Resultado" });
    usageDiv.createEl("p", {
      text: "Las sugerencias aparecen al inicio de la nota en un callout colapsable",
    });

    usageDiv.createEl("p", {
      text: "✓ Tus propiedades personalizadas nunca se modifican",
      cls: "mod-success",
    });
  }
}
