#!/usr/bin/env node
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const color_pattern =
	/#[0-9a-f]{3,8}\b|(?:rgb|rgba|hsl|hsla|oklch|lab|lch)\s*\(|\b(?:black|white|red|green|blue|gray|grey|orange|purple|pink|yellow|brown)\b/i;
const fixed_unit_pattern = /(?:^|[-\s,(+])(?:\d*\.)?\d+(?:px|rem|em|ch|ex|cm|mm|in|pt|pc|fr)\b/i;
const declaration_pattern = /(?:^|(?<=[;{}]))\s*([\w-]+)\s*:\s*([^;{}]+);/gm;

function line_number(source, index) {
	return source.slice(0, index).split('\n').length;
}

function style_sources(source, path_name) {
	if (extname(path_name) === '.css') return [{ source, offset: 0 }];
	const styles = [];
	const style_pattern = /<style(?:\s[^>]*)?>([\s\S]*?)<\/style>/gi;
	for (const match of source.matchAll(style_pattern)) {
		styles.push({ source: match[1], offset: match.index + match[0].indexOf(match[1]) });
	}
	return styles;
}

export function find_css_token_violations(source, path_name = 'inline.css') {
	if (path_name.endsWith('tokens.css')) return [];
	const violations = [];
	for (const style_source of style_sources(source, path_name)) {
		const without_comments = style_source.source.replace(/\/\*[\s\S]*?\*\//g, '');
		for (const match of without_comments.matchAll(declaration_pattern)) {
			const property_name = match[1].toLowerCase();
			const property_value = match[2].trim();
			if (property_name.startsWith('--')) continue;

			const raw_color = color_pattern.test(property_value);
			const raw_fixed_unit = fixed_unit_pattern.test(property_value);
			const raw_line_height =
				property_name === 'line-height' && /^(?:\d*\.)?\d+$/.test(property_value);
			if (!raw_color && !raw_fixed_unit && !raw_line_height) continue;

			const source_index = style_source.offset + match.index + match[0].indexOf(property_name);
			const reasons = [
				raw_color ? 'raw color' : '',
				raw_fixed_unit ? 'raw fixed size' : '',
				raw_line_height ? 'raw line height' : ''
			].filter(Boolean);
			violations.push({
				path: path_name,
				line: line_number(source, source_index),
				property: property_name,
				value: property_value,
				reason: reasons.join(', ')
			});
		}
	}
	return violations;
}

function source_files(directory) {
	const files = [];
	for (const entry_name of readdirSync(directory)) {
		const entry_path = join(directory, entry_name);
		const entry_stats = statSync(entry_path);
		if (entry_stats.isDirectory()) files.push(...source_files(entry_path));
		else if (['.css', '.svelte'].includes(extname(entry_name))) files.push(entry_path);
	}
	return files;
}

function run_cli() {
	const project_root = resolve(fileURLToPath(new URL('..', import.meta.url)));
	const src_root = join(project_root, 'src');
	const violations = source_files(src_root).flatMap((file_path) =>
		find_css_token_violations(readFileSync(file_path, 'utf8'), relative(project_root, file_path))
	);
	if (violations.length === 0) {
		console.log('CSS token check passed');
		return;
	}
	for (const violation of violations) {
		console.error(
			`${violation.path}:${violation.line} ${violation.property}: ${violation.reason} (${violation.value})`
		);
	}
	process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run_cli();
