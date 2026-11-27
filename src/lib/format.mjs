// Minimal inline formatting for rule text: **bold**, *italic*, [text](url), and [[rule.id]] cross-references.
import { linkRefs } from './rulebook.mjs';

const esc = (s) =>
	String(s ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');

export function inline(text, book, base) {
	let html = esc(text);
	html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
	html = html.replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<em>$2</em>');
	html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');
	if (book) html = linkRefs(html, book, base);
	return html;
}

export const DISCIPLINE_LABEL = { bullseye: 'Bullseye', '3d': '3D' };

export function disciplineBadge(list) {
	if (!list || list.length !== 1) return null;
	return `${DISCIPLINE_LABEL[list[0]]} only`;
}

export const CHANGE_LABEL = {
	none: 'Same as official text',
	editorial: 'Reworded, same meaning',
	restructured: 'Moved or combined',
	correction: 'Error corrected',
	proposed: 'Proposed new rule',
};
