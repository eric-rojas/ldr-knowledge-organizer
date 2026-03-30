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
		const markedConcepts = TextProcessing.extractMarkedConcepts(content);
		const hashtags = TextProcessing.extractHashtags(content);

		// Hashtags tienen el mismo tratamiento que :::: y ====
		// Se incluyen en user_marked para que tengan peso 3x en TF-IDF
		const userMarked = [...new Set([...markedConcepts, ...hashtags])];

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
				user_marked: userMarked,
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
				tags: hashtags
			},
			analyzed: false,
			last_analysis: null
		};
	}
	
	/**
	 * Actualiza frontmatter preservando el orden exacto de las propiedades existentes.
	 * Las propiedades canónicas se actualizan en su posición original.
	 * Las propiedades personalizadas del usuario no se tocan ni se mueven.
	 * Si falta alguna propiedad canónica, se añade al final en el orden correcto.
	 */
	updateFrontmatter(
		existingFrontmatter: VisibleFrontmatter | null,
		content: string,
		file: TFile
	): VisibleFrontmatter {
		const hiddenMeta = this.analyzeContent(content, file);
		const currentTags = hiddenMeta.relations.tags;

		// Valores actualizados para cada clave canónica
		const canonicalValues: Record<string, unknown> = {
			title:    file.basename,
			type:     existingFrontmatter?.type    || 'concept',
			status:   existingFrontmatter?.status  || 'draft',
			tags:     currentTags.length > 0 ? currentTags : (existingFrontmatter?.tags || []),
			created:  existingFrontmatter?.created || new Date(file.stat.ctime).toISOString(),
			modified: new Date(file.stat.mtime).toISOString(),
			_ko:      hiddenMeta,
		};

		// Orden canónico para claves que no estaban previamente
		const canonicalOrder = ['title', 'type', 'status', 'tags', 'created', 'modified', '_ko'];

		if (existingFrontmatter) {
			// Recorrer claves existentes en su orden original
			const result: Record<string, unknown> = {};
			const placed = new Set<string>();

			for (const key of Object.keys(existingFrontmatter)) {
				if (key in canonicalValues) {
					result[key] = canonicalValues[key];
					placed.add(key);
				} else {
					// Propiedad personalizada del usuario → se mantiene intacta
					result[key] = (existingFrontmatter as Record<string, unknown>)[key];
				}
			}

			// Añadir al final las canónicas que no existían aún (en orden canónico)
			for (const key of canonicalOrder) {
				if (!placed.has(key)) {
					result[key] = canonicalValues[key];
				}
			}

			return result as unknown as VisibleFrontmatter;
		}

		// Sin frontmatter existente → crear con orden canónico
		return {
			title:    file.basename,
			type:     'concept',
			status:   'draft',
			tags:     currentTags.length > 0 ? currentTags : [],
			created:  new Date(file.stat.ctime).toISOString(),
			modified: new Date(file.stat.mtime).toISOString(),
			_ko:      hiddenMeta
		};
	}
}
