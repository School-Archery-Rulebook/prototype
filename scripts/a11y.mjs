// Runs axe-core accessibility checks (WCAG 2.2 A and AA rules) on every built page, in light and dark themes.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';

const DIST = path.resolve('dist');
const BASE = '/prototype';
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };

const server = http
	.createServer((req, res) => {
		let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
		if (!p.startsWith(BASE)) return res.writeHead(404).end();
		p = path.join(DIST, p.slice(BASE.length));
		if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
		if (!fs.existsSync(p)) return res.writeHead(404).end();
		res.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' });
		fs.createReadStream(p).pipe(res);
	})
	.listen(0);
const port = server.address().port;

const pages = [];
const walk = (dir) => {
	for (const f of fs.readdirSync(dir)) {
		const full = path.join(dir, f);
		if (fs.statSync(full).isDirectory()) walk(full);
		else if (f === 'index.html') pages.push('/' + path.relative(DIST, path.dirname(full)).replace(/\\/g, '/'));
	}
};
walk(DIST);

const browser = await chromium.launch();
let problems = 0;
for (const theme of ['light', 'dark']) {
	const context = await browser.newContext({ colorScheme: theme });
	const page = await context.newPage();
	for (const p of pages) {
		const url = `http://localhost:${port}${BASE}${p === '/' ? '' : p}/`.replace(/\/+$/, '/');
		await page.goto(url);
		await page.evaluate((t) => {
			document.documentElement.dataset.theme = t;
			document.querySelectorAll('details').forEach((d) => (d.open = true));
		}, theme);
		const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
		for (const v of result.violations) {
			problems++;
			console.error(`✗ [${theme}] ${p}: ${v.id} (${v.impact}) ${v.help} — ${v.nodes.length} element(s)`);
			for (const n of v.nodes.slice(0, 3)) console.error(`    ${n.target.join(' ')}: ${n.failureSummary?.split('\n')[1] ?? ''}`);
		}
	}
	await context.close();
}
await browser.close();
server.close();
console.log(problems ? `\n${problems} accessibility problem(s) on ${pages.length} pages.` : `✓ No axe violations on ${pages.length} pages (light and dark).`);
process.exit(problems ? 1 : 0);
