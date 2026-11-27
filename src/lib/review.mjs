// Collects data for the review pages: differences, open questions and the concordance.
import { walk } from './rulebook.mjs';

export function allNodes(book) {
	const out = [];
	for (const a of book.articles) for (const [n] of walk(a.children)) out.push({ node: n, article: a });
	return out;
}

export function questions(book) {
	const qs = [];
	for (const { node, article } of allNodes(book)) {
		if (node.question) qs.push({ node, article, text: node.question, from: node.layer === 'add' ? 'state' : 'national' });
		for (const a of node.amendments ?? []) if (a.question) qs.push({ node, article, text: a.question, from: 'state' });
		for (const f of node.flags ?? []) if (f.question) qs.push({ node, article, text: f.question, from: 'state' });
		if (node.omitted?.question) qs.push({ node, article, text: node.omitted.question, from: 'state' });
	}
	return qs;
}

export function concordance(book) {
	const rows = [];
	for (const { node, article } of allNodes(book))
		for (const s of node.src) rows.push({ key: s.key, ref: s.ref, source: s.source, node, article });
	const order = (r) => r.split(/[.\s]/).map((p) => (/^\d+$/.test(p) ? p.padStart(4, '0') : p)).join('.');
	rows.sort((a, b) => (a.key === b.key ? order(a.ref).localeCompare(order(b.ref)) : 0));
	const groups = new Map();
	for (const r of rows) {
		if (!groups.has(r.key)) groups.set(r.key, []);
		groups.get(r.key).push(r);
	}
	return groups;
}
