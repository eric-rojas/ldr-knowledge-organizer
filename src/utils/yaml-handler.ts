// src/utils/yaml-handler.ts

import * as yaml from 'js-yaml';
import { VisibleFrontmatter, ParsedNote } from '../types/metadata';

/**
 * Parsea el contenido separando frontmatter y cuerpo
 */
export function parseFrontmatter(content: string): ParsedNote {
	const frontmatterRegex = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/;
	const match = content.match(frontmatterRegex);
	
	if (!match) {
		return {
			frontmatter: null,
			body: content
		};
	}
	
	try {
		const yamlContent = match[1];
		const body = match[2];
		const frontmatter = yaml.load(yamlContent) as VisibleFrontmatter;
		
		return { frontmatter, body };
	} catch (error) {
		console.error('Error parsing YAML:', error);
		return {
			frontmatter: null,
			body: content
		};
	}
}

/**
 * Convierte frontmatter a YAML
 */
export function frontmatterToYaml(frontmatter: VisibleFrontmatter): string {
	try {
		return yaml.dump(frontmatter, {
			indent: 2,
			lineWidth: -1,
			noRefs: true,
			sortKeys: false
		});
	} catch (error) {
		console.error('Error converting to YAML:', error);
		return '';
	}
}

/**
 * Reconstruye archivo con frontmatter y cuerpo
 */
export function stringifyWithFrontmatter(frontmatter: VisibleFrontmatter, body: string): string {
	const yamlContent = frontmatterToYaml(frontmatter);
	return `---\n${yamlContent}---\n${body}`;
}
