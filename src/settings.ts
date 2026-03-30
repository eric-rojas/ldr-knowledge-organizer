// src/settings.ts

export interface PluginSettings {
  // Keyword extraction
  maxKeywords: number;
  minWordLength: number;
  customStopwords: string[];

  // Python similarity analyzer
  minScore: number;
  maxSuggestions: number;
  forceRescan: boolean;

  // Phase 4 (future — mind maps)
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
