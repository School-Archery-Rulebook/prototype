// Loads rulebook content, applies state layers, generates numbering, and validates.
// Used by the Astro pages and by scripts/validate.mjs, so every check runs on every build.
import fs from 'node:fs';
import path from 'node:path';
import * as yaml from 'js-yaml';

const ROOT = process.env.RULEBOOK_ROOT ?? process.cwd();
const CONTENT = path.join(ROOT, 'content');

export const DISCIPLINES = ['bullseye', '3d'];
export const CHANGE_TYPES = ['none', 'editorial', 'restructured', 'correction', 'proposed'];
export const OVERLAY_TYPES = ['add', 'amend', 'omit', 'flag'];

const readYaml = (file) => {
	try {
		return yaml.load(fs.readFileSync(file, 'utf8'));
	} catch (e) {
		throw new RulebookError(`${path.relative(ROOT, file)}: ${e.reason ?? e.message} (line ${(e.mark?.line ?? 0) + 1})`);
	}
};
const listYaml = (dir) =>
	fs.existsSync(dir)
		? fs.readdirSync(dir).filter((f) => f.endsWith('.yml')).sort().map((f) => path.join(dir, f))
		: [];

/** Lettered labels for the fifth level: (a), (b), ... */
const letter = (i) => String.fromCharCode(97 + i);

class RulebookError extends Error {}

function fail(errors, msg) {
	errors.push(msg);
}

// ---------------------------------------------------------------- sources

export function loadSources() {
	const list = readYaml(path.join(CONTENT, 'sources.yml'));
	const byKey = new Map(list.map((s) => [s.key, s]));
	return { list, byKey };
}

/** "B 3.3.6" -> { key: 'B', ref: '3.3.6', source } */
export function parseSrc(src, sources, errors, where) {
	const arr = Array.isArray(src) ? src : src ? [src] : [];
	return arr.map((s) => {
		const m = String(s).match(/^(\S+)\s+(.+)$/);
		if (!m) {
			fail(errors, `${where}: source "${s}" must look like "KEY number"`);
			return { key: s, ref: '' };
		}
		const source = sources.byKey.get(m[1]);
		if (!source) fail(errors, `${where}: unknown source key "${m[1]}"`);
		return { key: m[1], ref: m[2], source };
	});
}

// ---------------------------------------------------------------- national book

function normalizeNode(raw, parentId, depth, ctx) {
	const { errors, sources, file } = ctx;
	const where = `${path.basename(file)} → ${parentId}.${raw?.key ?? '?'}`;
	if (!raw || typeof raw !== 'object') throw new RulebookError(`${where}: not a rule object`);
	if (!raw.key || !/^[a-z0-9][a-z0-9-]*$/.test(raw.key))
		fail(errors, `${where}: key "${raw.key}" must be lowercase letters, digits and hyphens`);
	const id = `${parentId}.${raw.key}`;
	const change = raw.change ?? 'none';
	if (!CHANGE_TYPES.includes(change)) fail(errors, `${id}: unknown change type "${change}"`);
	if (change !== 'none' && change !== 'proposed' && raw.was === undefined && change !== 'restructured')
		fail(errors, `${id}: change "${change}" needs "was" (the official wording)`);
	const squash = (t) =>
		String(t ?? '').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, ' ').trim();
	if (change !== 'none' && raw.was && raw.text && squash(raw.was) === squash(raw.text))
		fail(errors, `${id}: text is identical to the official wording ("was"); use change: none and remove "was"`);
	if ((change === 'correction' || change === 'proposed') && !raw.why)
		fail(errors, `${id}: change "${change}" needs "why"`);
	const disciplines = raw.disciplines ?? DISCIPLINES;
	for (const d of disciplines) if (!DISCIPLINES.includes(d)) fail(errors, `${id}: unknown discipline "${d}"`);
	if (!raw.text && !raw.title) fail(errors, `${id}: needs text or a title`);
	if (change !== 'proposed' && !raw.src) fail(errors, `${id}: every rule must cite its source ("src")`);
	if (depth > 5) fail(errors, `${id}: deeper than five levels`);
	const node = {
		id,
		key: raw.key,
		depth,
		title: raw.title ?? null,
		text: raw.text ?? '',
		subtitle: raw.subtitle ?? null,
		note: raw.note ?? null,
		figure: raw.figure ?? null,
		disciplines,
		src: parseSrc(raw.src, sources, errors, id),
		was: raw.was ?? null,
		change,
		why: raw.why ?? null,
		question: raw.question ?? null,
		layer: null,
		children: [],
	};
	node.children = (raw.children ?? []).map((c) => normalizeNode(c, id, depth + 1, ctx));
	return node;
}

function loadArticles(dir, ctx, prefix = '') {
	return listYaml(dir).map((file) => {
		const raw = readYaml(file);
		const lctx = { ...ctx, file };
		if (!raw.key) fail(ctx.errors, `${file}: article needs a key`);
		const article = {
			id: raw.key,
			key: raw.key,
			number: `${prefix}${raw.number}`,
			sort: raw.number,
			title: raw.title,
			summary: raw.summary ?? null,
			intro: raw.intro ?? null,
			introSrc: parseSrc(raw.introSrc, ctx.sources, ctx.errors, raw.key),
			layer: prefix ? 'state' : null,
			depth: 1,
			children: [],
		};
		article.children = (raw.rules ?? []).map((r) => normalizeNode(r, raw.key, 2, lctx));
		return article;
	});
}

// ---------------------------------------------------------------- traversal helpers

export function* walk(nodes, parent = null) {
	for (const n of nodes) {
		yield [n, parent];
		yield* walk(n.children ?? [], n);
	}
}

function indexBook(articles) {
	const index = new Map();
	for (const a of articles) {
		index.set(a.id, { node: a, parent: null, article: a });
		for (const [n, p] of walk(a.children, a)) index.set(n.id, { node: n, parent: p, article: a });
	}
	return index;
}

/** Number every node from its position. State-added rules get "KY1", "KY2" after national siblings. */
function numberBook(articles, statePrefix) {
	for (const a of articles) {
		a.num = String(a.number);
		const numberChildren = (parent) => {
			let natIdx = 0;
			let stateIdx = 0;
			for (const c of parent.children) {
				if (c.layer === 'add') {
					stateIdx += 1;
					c.num = `${parent.num}.${statePrefix}${stateIdx}`;
				} else if (c.depth >= 5) {
					c.num = `${parent.num}(${letter(natIdx)})`;
					natIdx += 1;
				} else {
					natIdx += 1;
					c.num = `${parent.num}.${natIdx}`;
				}
				numberChildren(c);
			}
		};
		numberChildren(a);
	}
}

// ---------------------------------------------------------------- state layers

export function listStates() {
	const dir = path.join(CONTENT, 'states');
	if (!fs.existsSync(dir)) return [];
	return fs
		.readdirSync(dir)
		.filter((d) => fs.existsSync(path.join(dir, d, 'state.yml')))
		.map((d) => ({ code: d, ...readYaml(path.join(dir, d, 'state.yml')) }));
}

function applyOverlays(articles, state, ctx) {
	const { errors, sources } = ctx;
	const file = path.join(CONTENT, 'states', state.code, 'overlays.yml');
	const overlays = fs.existsSync(file) ? readYaml(file) ?? [] : [];
	const index = indexBook(articles);
	const applied = [];
	for (const [i, o] of overlays.entries()) {
		const where = `${state.code}/overlays.yml #${i + 1} (${o.target})`;
		if (!OVERLAY_TYPES.includes(o.type)) {
			fail(errors, `${where}: type must be one of ${OVERLAY_TYPES.join(', ')}`);
			continue;
		}
		const hit = index.get(o.target);
		if (!hit) {
			fail(errors, `${where}: target rule does not exist`);
			continue;
		}
		if (!o.src) fail(errors, `${where}: overlay must cite its source ("src")`);
		const src = parseSrc(o.src, sources, errors, where);
		const disciplines = o.disciplines ?? DISCIPLINES;
		const base = {
			type: o.type,
			state: state.code,
			src,
			was: o.was ?? null,
			marked: o.marked ?? true,
			why: o.why ?? null,
			question: o.question ?? null,
			change: o.change ?? (o.was ? 'editorial' : 'none'),
			disciplines,
		};
		if (o.type === 'amend') {
			if (!o.tightens) fail(errors, `${where}: an amend must declare "tightens: true" (states may only add to or tighten national rules)`);
			if (!o.text) fail(errors, `${where}: an amend needs replacement text`);
			const node = hit.node;
			node.amendments = node.amendments ?? [];
			node.amendments.push({ ...base, text: o.text, tightens: !!o.tightens, mode: o.mode ?? 'replace' });
			applied.push({ ...base, target: node, text: o.text });
		} else if (o.type === 'flag') {
			if (!o.text) fail(errors, `${where}: a flag needs text describing the difference`);
			if (!o.question) fail(errors, `${where}: a flag needs a question`);
			(hit.node.flags = hit.node.flags ?? []).push({ ...base, text: o.text });
			applied.push({ ...base, target: hit.node, text: o.text });
		} else if (o.type === 'omit') {
			hit.node.omitted = { ...base, text: o.text ?? null };
			applied.push({ ...base, target: hit.node, text: o.text ?? null });
		} else if (o.type === 'add') {
			if (!o.key) fail(errors, `${where}: an add needs a key for the new rule`);
			const parent = hit.node;
			const child = {
				id: `${parent.id}.${state.code}-${o.key}`,
				key: `${state.code}-${o.key}`,
				depth: (parent.depth ?? 1) + 1,
				title: o.title ?? null,
				text: o.text,
				note: o.note ?? null,
				figure: null,
				disciplines,
				src,
				was: o.was ?? null,
				change: base.change,
				why: o.why ?? null,
				question: o.question ?? null,
				layer: 'add',
				state: state.code,
				marked: base.marked,
				children: [],
			};
			parent.children.push(child);
			applied.push({ ...base, target: child, parentRule: parent, text: o.text });
		}
	}
	return applied;
}

// ---------------------------------------------------------------- interpretations & glossary

function loadInterpretations(scope, ctx) {
	const file = path.join(CONTENT, 'interpretations', `${scope}.yml`);
	if (!fs.existsSync(file)) return [];
	return (readYaml(file) ?? []).map((it, i) => ({
		...it,
		scope,
		src: parseSrc(it.src, ctx.sources, ctx.errors, `interpretations/${scope}.yml #${i + 1}`),
	}));
}

export function loadGlossary() {
	const file = path.join(CONTENT, 'glossary.yml');
	return fs.existsSync(file) ? readYaml(file) : [];
}

// ---------------------------------------------------------------- cross-references

const REF = /\[\[([a-z0-9.-]+)\]\]/g;

function checkRefs(index, articles, interpretations, errors, label) {
	const check = (text, where) => {
		for (const m of String(text ?? '').matchAll(REF))
			if (!index.has(m[1])) fail(errors, `${label}: ${where} links to [[${m[1]}]], which does not exist`);
	};
	for (const a of articles) {
		check(a.intro, a.id);
		for (const [n] of walk(a.children)) {
			check(n.text, n.id);
			check(n.note, n.id);
			check(n.why, n.id);
			check(n.question, n.id);
			for (const am of n.amendments ?? []) check(am.text, `${n.id} (amendment)`);
		}
	}
	for (const it of interpretations) {
		for (const r of it.rules ?? []) if (!index.has(r)) fail(errors, `${label}: interpretation ${it.id} cites missing rule ${r}`);
		check(it.situation, it.id);
		check(it.ruling, it.id);
	}
}

// ---------------------------------------------------------------- public API

const cache = new Map();

/**
 * Build a complete rulebook. scope = 'national' or a state code such as 'ky'.
 * Returns articles (numbered), an index by permanent ID, the overlays applied, interpretations and errors.
 */
export function buildBook(scope = 'national') {
	// The dev server sets RULEBOOK_CACHE=0 so edits to content files show on the next page load.
	const useCache = process.env.RULEBOOK_CACHE !== '0';
	if (useCache && cache.has(scope)) return cache.get(scope);
	const errors = [];
	const sources = loadSources();
	const ctx = { errors, sources };
	const national = loadArticles(path.join(CONTENT, 'national'), ctx);
	let articles = national;
	let state = null;
	let applied = [];
	let stateArticles = [];
	if (scope !== 'national') {
		state = listStates().find((s) => s.code === scope);
		if (!state) throw new RulebookError(`Unknown state "${scope}"`);
		applied = applyOverlays(articles, state, ctx);
		stateArticles = loadArticles(path.join(CONTENT, 'states', scope, 'articles'), ctx, `${state.prefix}-`);
		articles = [...articles, ...stateArticles];
	}
	numberBook(articles, state ? state.prefix : '');
	const index = indexBook(articles);

	// Unique permanent IDs.
	const seen = new Set();
	for (const a of articles) for (const [n] of walk([a])) {
		if (seen.has(n.id)) fail(errors, `${scope}: duplicate permanent ID ${n.id}`);
		seen.add(n.id);
	}

	const interpretations = [
		...loadInterpretations('national', ctx),
		...(state ? loadInterpretations(state.code, ctx) : []),
	];
	for (const it of interpretations) {
		for (const r of it.rules ?? []) {
			const hit = index.get(r);
			if (hit) (hit.node.interpretations = hit.node.interpretations ?? []).push(it);
		}
	}
	checkRefs(index, articles, interpretations, errors, scope);
	if (scope === 'national')
		for (const t of loadGlossary())
			for (const r of t.rules ?? []) if (!index.has(r)) fail(errors, `glossary: "${t.term}" cites missing rule ${r}`);

	const book = { scope, state, articles, index, applied, interpretations, errors, sources };
	if (useCache) cache.set(scope, book);
	return book;
}

/** Replace [[permanent.id]] with a link showing the citation number. */
export function linkRefs(text, book, base) {
	return String(text ?? '').replace(REF, (_, id) => {
		const hit = book.index.get(id);
		if (!hit) return id;
		return `<a href="${base}${book.scope}/${hit.article.id}/#${id}" class="xref">${hit.node.num}</a>`;
	});
}

export function sourceLabel(s) {
	if (!s.source) return `${s.key} ${s.ref}`;
	return `${s.source.short} ${s.ref}`;
}
