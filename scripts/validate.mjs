// Checks every rulebook (national and each state) and fails the build on any error.
import { buildBook, listStates, walk } from '../src/lib/rulebook.mjs';

let failed = false;
for (const scope of ['national', ...listStates().map((s) => s.code)]) {
	const book = buildBook(scope);
	let count = 0;
	for (const a of book.articles) for (const _ of walk(a.children)) count++;
	if (book.errors.length) {
		failed = true;
		console.error(`\n✗ ${scope}: ${book.errors.length} problem(s)`);
		for (const e of book.errors) console.error(`  - ${e}`);
	} else {
		console.log(`✓ ${scope}: ${book.articles.length} articles, ${count} rules, ${book.applied.length} state changes, ${book.interpretations.length} interpretations`);
	}
}
if (failed) process.exit(1);
