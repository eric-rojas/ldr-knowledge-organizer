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

    // COMMAND 1: Analyze current note — extracts metadata and concepts
    this.addCommand({
      id: "analyze-note",
      name: "Analyze current note",
      editorCallback: async (editor, view) => {
        const file = view.file;
        if (!file) {
          new Notice("No active file");
          return;
        }
        await this.analyzeNote(file);
      },
    });

    // COMMAND 2: Analyze entire vault — finds connections across all formatted notes
    this.addCommand({
      id: "analyze-vault",
      name: "Analyze entire vault",
      callback: async () => {
        await this.analyzeVault();
      },
    });

    // COMMAND 3: Connect current note — finds similar notes for the active file only
    this.addCommand({
      id: "connect-note",
      name: "Connect current note",
      editorCallback: async (editor, view) => {
        const file = view.file;
        if (!file) {
          new Notice("No active file");
          return;
        }
        await this.connectNote(file);
      },
    });

    // Register settings tab
    this.addSettingTab(new KnowledgeOrganizerSettingTab(this.app, this));

    console.log("LDR Knowledge Organizer loaded");
  }

  onunload() {
    console.log("LDR Knowledge Organizer unloaded");
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
    this.frontmatterBuilder = new FrontmatterBuilder(this.settings);
  }

  /**
   * COMMAND 1: Analyzes a note and updates its hidden metadata (_ko field).
   * Preserves all existing user-defined frontmatter properties and their order.
   */
  async analyzeNote(file: TFile) {
    try {
      const content = await this.app.vault.read(file);
      const { frontmatter, body } = parseFrontmatter(content);

      // Update frontmatter while preserving user properties and key order
      const updatedFrontmatter = this.frontmatterBuilder.updateFrontmatter(
        frontmatter,
        body,
        file,
      );

      // Rebuild file with updated frontmatter
      const newContent = stringifyWithFrontmatter(updatedFrontmatter, body);
      await this.app.vault.modify(file, newContent);

      new Notice("✓ Note analyzed");
    } catch (error) {
      console.error("Error analyzing note:", error);
      new Notice("Error analyzing note");
    }
  }

  /**
   * COMMAND 2: Runs the Python analyzer on the entire vault.
   * Only processes notes that already have _ko metadata.
   */
  async analyzeVault() {
    const vaultPath = (this.app.vault.adapter as any).basePath;
    const scriptPath = this.pythonExecutor.getScriptPath(vaultPath);

    new Notice("🔍 Analyzing vault...");

    const result = await this.pythonExecutor.runAnalyzer({
      vaultPath: vaultPath,
      scriptPath: scriptPath,
      minScore: this.settings.minScore,
      maxSuggestions: this.settings.maxSuggestions,
      force: this.settings.forceRescan,
      verbose: false,
    });

    if (result.success) {
      new Notice("✅ Vault analysis complete");
      console.log("Analysis result:", result.output);
    } else {
      new Notice("❌ Error analyzing vault");
      console.error("Error:", result.output);
    }
  }

  /**
   * COMMAND 3: Connects the current note to similar notes in the vault.
   * Updates _ko.relations.suggested_links and adds a visible callout.
   */
  async connectNote(file: TFile) {
    const vaultPath = (this.app.vault.adapter as any).basePath;
    const scriptPath = this.pythonExecutor.getScriptPath(vaultPath);
    const relativePath = this.pythonExecutor.getRelativePath(
      vaultPath,
      file.path,
    );

    new Notice("🔍 Finding similar notes...");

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
      new Notice("✅ Connections found");
      console.log("Result:", result.output);

      // Reload active file to reflect changes
      await this.app.workspace.getActiveFile();
    } else {
      new Notice("❌ Error finding connections");
      console.error("Error:", result.output);
    }
  }
}

/**
 * Plugin settings tab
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

    containerEl.createEl("h2", { text: "LDR | Knowledge Organizer" });

    containerEl.createEl("p", {
      text: "Analyzes your notes and stores metadata in a hidden _ko field without affecting your custom frontmatter properties.",
    });

    // === EXTRACTION SETTINGS ===
    containerEl.createEl("h3", { text: "Analysis Settings" });

    new Setting(containerEl)
      .setName("Max keywords")
      .setDesc("Number of keywords to extract automatically from note content")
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
      .setName("Minimum word length")
      .setDesc("Minimum number of characters for a word to be considered a keyword")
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

    // === SIMILARITY ANALYZER (PYTHON) ===
    containerEl.createEl("h3", { text: "Similarity Analyzer (Python)" });

    containerEl.createEl("p", {
      text: "Python script located at: .obsidian/plugins/ldr-knowledge-organizer/analyzer/",
      cls: "setting-item-description",
    });

    new Setting(containerEl)
      .setName("Minimum score")
      .setDesc(
        "Similarity threshold (0.0 – 1.0). Lower values return more suggestions.",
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
      .setName("Max suggestions")
      .setDesc("Maximum number of similar notes to suggest per note")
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
      .setName("Force re-analysis")
      .setDesc("Ignore cache and re-analyze all notes from scratch")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.forceRescan)
          .onChange(async (value) => {
            this.plugin.settings.forceRescan = value;
            await this.plugin.saveSettings();
          }),
      );

    // === MIND MAPS (FUTURE — Phase 4) ===
    containerEl.createEl("h3", { text: "Mind Maps (Phase 4 — coming soon)" });

    new Setting(containerEl)
      .setName("Output directory")
      .setDesc("Folder where mind maps (.canvas files) will be saved")
      .addText((text) =>
        text
          .setPlaceholder("Maps")
          .setValue(this.plugin.settings.outputDirectory)
          .onChange(async (value) => {
            this.plugin.settings.outputDirectory = value;
            await this.plugin.saveSettings();
          }),
      );

    // === HOW TO USE ===
    containerEl.createEl("h3", { text: "How to use" });

    const usageDiv = containerEl.createDiv();
    usageDiv.createEl("h4", { text: "Step 1: Format your note" });
    usageDiv.createEl("p", { text: "1. Write your note normally" });
    usageDiv.createEl("p", {
      text: "2. Mark important concepts: ==concept==  or  ::concept::  or  #tag",
    });
    usageDiv.createEl("p", {
      text: "3. Compound concepts work too: ::machine learning:: splits into 'machine' and 'learning' automatically",
    });
    usageDiv.createEl("p", {
      text: '4. Run "Analyze current note" (Ctrl+P)',
    });

    usageDiv.createEl("h4", { text: "Step 2: Find connections" });
    usageDiv.createEl("p", {
      text: '• "Connect current note" — analyzes the active note only',
    });
    usageDiv.createEl("p", {
      text: '• "Analyze entire vault" — processes all formatted notes',
    });

    usageDiv.createEl("h4", { text: "Result" });
    usageDiv.createEl("p", {
      text: "Suggestions appear at the top of the note inside a collapsible callout",
    });

    usageDiv.createEl("p", {
      text: "✓ Your custom frontmatter properties are never modified or reordered",
      cls: "mod-success",
    });
  }
}
