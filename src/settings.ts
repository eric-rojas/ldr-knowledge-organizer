// src/settings.ts

export interface PluginSettings {
  // Extracción
  maxKeywords: number;
  minWordLength: number;
  customStopwords: string[];

  // Analizador Python
  minScore: number;
  maxSuggestions: number;
  forceRescan: boolean;

  // Fase 4 (futuro)
  outputDirectory: string;
}

export const DEFAULT_SETTINGS: PluginSettings = {
  maxKeywords: 10,
  minWordLength: 4,
  customStopwords: [],
  minScore: 0.12,
  maxSuggestions: 10,
  forceRescan: false,
  outputDirectory: "Maps",
};
