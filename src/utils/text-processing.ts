// src/utils/text-processing.ts

/**
 * Normaliza un token: minúsculas y sin acentos/tildes
 * ip = IP = iP = Ip = íp → ip
 */
export function normalizeToken(token: string): string {
	return token
		.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.trim();
}

/**
 * Stopwords en español e inglés
 */
const STOPWORDS = new Set([
	// Español
	'el', 'la', 'de', 'que', 'y', 'a', 'en', 'un', 'ser', 'se',
	'no', 'haber', 'por', 'con', 'su', 'para', 'como', 'estar',
	'tener', 'le', 'lo', 'todo', 'pero', 'más', 'hacer', 'o',
	'poder', 'decir', 'este', 'ir', 'otro', 'ese', 'si', 'me',
	'ya', 'ver', 'porque', 'dar', 'cuando', 'él', 'muy', 'sin',
	'vez', 'mucho', 'saber', 'qué', 'sobre', 'mi', 'alguno', 'mismo',
	'yo', 'también', 'hasta', 'año', 'dos', 'querer', 'entre', 'así',
	'primero', 'desde', 'grande', 'eso', 'ni', 'nos', 'llegar', 'pasar',
	// Inglés
	'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have',
	'i', 'it', 'for', 'not', 'on', 'with', 'he', 'as', 'you',
	'do', 'at', 'this', 'but', 'his', 'by', 'from', 'they', 'we',
	'say', 'her', 'she', 'or', 'an', 'will', 'my', 'one', 'all',
	'would', 'there', 'their', 'what', 'so', 'up', 'out', 'if', 'about',
	'who', 'get', 'which', 'go', 'me', 'when', 'make', 'can', 'like'
]);

/**
 * Extrae keywords usando frecuencia simple (TF)
 */
export function extractKeywords(
	text: string, 
	topN: number = 10, 
	customStopwords: string[] = [],
	minWordLength: number = 4
): string[] {
	// Combinar stopwords
	const allStopwords = new Set([...STOPWORDS, ...customStopwords.map(w => w.toLowerCase())]);
	
	// Limpiar y tokenizar
	const words = text
		.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '') // Eliminar acentos/tildes
		.replace(/[^\w\s]/g, ' ')
		.split(/\s+/)
		.filter(word => 
			word.length >= minWordLength && 
			!allStopwords.has(word) &&
			!/^\d+$/.test(word) // Eliminar números puros
		);
	
	// Contar frecuencias
	const frequency = new Map<string, number>();
	for (const word of words) {
		frequency.set(word, (frequency.get(word) || 0) + 1);
	}
	
	// Ordenar por frecuencia y tomar top N
	return Array.from(frequency.entries())
		.sort((a, b) => b[1] - a[1])
		.slice(0, topN)
		.map(([word]) => word);
}

/**
 * Extrae títulos de secciones (headings)
 */
export function extractHeadings(content: string): string[] {
	const headingRegex = /^#{1,6}\s+(.+)$/gm;
	const headings: string[] = [];
	let match;
	
	while ((match = headingRegex.exec(content)) !== null) {
		headings.push(match[1].trim());
	}
	
	return headings;
}

/**
 * Extrae conceptos marcados ==así== o ::así::
 * Normaliza mayúsculas/acentos y expande palabras compuestas.
 * Ej: ::machine learning:: → ["machine learning", "machine", "learning"]
 */
export function extractMarkedConcepts(content: string): string[] {
	const concepts: string[] = [];

	const addConcept = (raw: string) => {
		const concept = normalizeToken(raw);
		if (!concept) return;
		concepts.push(concept);
		// Expandir palabras compuestas en sus componentes individuales
		const words = concept.split(/\s+/).filter(w => w.length >= 2);
		if (words.length > 1) {
			concepts.push(...words);
		}
	};

	// Buscar ==concepto==
	const highlightRegex = /==([^=]+)==/g;
	let match;
	while ((match = highlightRegex.exec(content)) !== null) {
		addConcept(match[1].trim());
	}

	// Buscar ::concepto::
	const customRegex = /::([^:]+)::/g;
	while ((match = customRegex.exec(content)) !== null) {
		addConcept(match[1].trim());
	}

	// Eliminar duplicados y retornar
	return [...new Set(concepts)];
}

/**
 * Extrae enlaces wiki [[link]]
 */
export function extractWikiLinks(content: string): string[] {
	const linkRegex = /\[\[([^\]]+)\]\]/g;
	const links: string[] = [];
	let match;
	
	while ((match = linkRegex.exec(content)) !== null) {
		// Puede tener alias: [[nota|alias]]
		const linkPart = match[1].split('|')[0].trim();
		links.push(linkPart);
	}
	
	return [...new Set(links)];
}

/**
 * Extrae hashtags #tag, normalizando mayúsculas y acentos
 * #IP = #ip = #Ip = #íp → "ip"
 */
export function extractHashtags(content: string): string[] {
	const tagRegex = /#(\w+)/g;
	const tags: string[] = [];
	let match;

	while ((match = tagRegex.exec(content)) !== null) {
		const normalized = normalizeToken(match[1]);
		if (normalized) tags.push(normalized);
	}

	return [...new Set(tags)];
}

/**
 * Cuenta palabras en el texto
 */
export function countWords(text: string): number {
	const words = text.split(/\s+/).filter(word => word.length > 0);
	return words.length;
}

/**
 * Detecta si el contenido tiene bloques de código
 */
export function hasCodeBlocks(content: string): boolean {
	return /```/.test(content);
}

/**
 * Detecta si el contenido tiene fórmulas matemáticas
 */
export function hasMathContent(content: string): boolean {
	return /\$\$|\\\[|\\\(/.test(content);
}

/**
 * Detecta si el contenido tiene imágenes
 */
export function hasImages(content: string): boolean {
	return /!\[.*?\]\(.*?\)/.test(content);
}

/**
 * Detecta si el contenido tiene tablas markdown
 */
export function hasTables(content: string): boolean {
	// Buscar líneas que empiecen con | y contengan al menos un |
	return /^\|.+\|/m.test(content);
}
