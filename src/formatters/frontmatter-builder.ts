// src/formatters/frontmatter-builder.ts

import { TFile } from 'obsidian';
import { HiddenMetadata, VisibleFrontmatter } from '../types/metadata';
import * as TextProcessing from '../utils/text-processing';
import { PluginSettings } from '../settings';

export class FrontmatterBuilder {
	private settings: PluginSettings;
	
	constructor(settings: PluginSettings) {
		this.settings = settings;
	}
	
	/**
	 * Analiza el contenido y crea metadatos ocultos
	 */
	analyzeContent(content: string, file: TFile): HiddenMetadata {
		const headings = TextProcessing.extractHeadings(content);
		
		return {
			structure: {
				word_count: TextProcessing.countWords(content),
				headings: headings,
				has_code: TextProcessing.hasCodeBlocks(content),
				has_math: TextProcessing.hasMathContent(content),
				has_images: TextProcessing.hasImages(content),
				has_tables: TextProcessing.hasTables(content)
			},
			concepts: {
				user_marked: TextProcessing.extractMarkedConcepts(content),
				auto_keywords: TextProcessing.extractKeywords(
					content,
					this.settings.maxKeywords,
					this.settings.customStopwords,
					this.settings.minWordLength
				),
				from_headings: headings
			},
			relations: {
				explicit_links: TextProcessing.extractWikiLinks(content),
				suggested_links: [],  // Se llena en Fase 2
				tags: TextProcessing.extractHashtags(content)
			},
			analyzed: false,
			last_analysis: null
		};
	}
	
	/**
	 * Actualiza frontmatter preservando propiedades del usuario
	 */
	updateFrontmatter(
		existingFrontmatter: VisibleFrontmatter | null,
		content: string,
		file: TFile
	): VisibleFrontmatter {
		// Analizar contenido
		const hiddenMeta = this.analyzeContent(content, file);
		
		// Extraer tags del contenido (siempre actualizado)
		const currentTags = hiddenMeta.relations.tags;
		
		// Si hay frontmatter existente
		if (existingFrontmatter) {
			// Crear objeto base con todas las propiedades existentes
			const updated = { ...existingFrontmatter };
			
			// SIEMPRE actualizar estos campos (incluso si fueron eliminados)
			updated.title = file.basename;  // Actualizar del nombre del archivo
			updated.type = existingFrontmatter.type || 'concept';  // Regenerar si no existe
			updated.status = existingFrontmatter.status || 'draft';  // Regenerar si no existe
			updated.tags = currentTags.length > 0 ? currentTags : (existingFrontmatter.tags || []);  // Actualizar tags
			updated.created = existingFrontmatter.created || new Date(file.stat.ctime).toISOString();  // Regenerar si no existe
			updated.modified = new Date(file.stat.mtime).toISOString();  // SIEMPRE actualizar
			
			// Actualizar metadatos ocultos
			updated._ko = hiddenMeta;
			
			return updated;
		}
		
		// Si no hay frontmatter, crear uno completo
		return {
			title: file.basename,
			type: 'concept',
			status: 'draft',
			tags: currentTags.length > 0 ? currentTags : [],
			created: new Date(file.stat.ctime).toISOString(),
			modified: new Date(file.stat.mtime).toISOString(),
			_ko: hiddenMeta
		};
	}
}
