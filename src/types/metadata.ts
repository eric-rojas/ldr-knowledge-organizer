// src/types/metadata.ts

/**
 * Metadatos que se guardan de forma oculta en el campo _ko
 */
export interface HiddenMetadata {
	// Estructura del documento
	structure: {
		word_count: number;
		headings: string[];
		has_code: boolean;
		has_math: boolean;
		has_images: boolean;
		has_tables: boolean;
	};
	
	// Conceptos extraídos
	concepts: {
		user_marked: string[];  // Marcados con ==texto==
		auto_keywords: string[];  // Extraídos automáticamente
		from_headings: string[];  // Desde los títulos
	};
	
	// Relaciones
	relations: {
		explicit_links: string[];  // [[enlaces]] en el texto
		suggested_links: Array<{note: string; score?: number; reason?: string}>;
		tags: string[];  // #tags del texto
	};
	
	// Estado de análisis
	analyzed: boolean;
	last_analysis: string | null;
}

/**
 * Frontmatter que ve el usuario
 * Solo contiene propiedades opcionales que el usuario puede añadir
 */
export interface VisibleFrontmatter {
	// Campo especial oculto del plugin
	_ko?: HiddenMetadata;
	
	// Permitir cualquier propiedad custom del usuario
	[key: string]: any;
}

export interface ParsedNote {
	frontmatter: VisibleFrontmatter | null;
	body: string;
}
