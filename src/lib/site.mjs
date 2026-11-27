// Navigation shared by all rulebook pages.
import { buildBook, listStates } from './rulebook.mjs';

export const scopes = () => ['national', ...listStates().map((s) => s.code)];

export const scopeName = (scope) =>
	scope === 'national' ? 'National' : listStates().find((s) => s.code === scope)?.name ?? scope;

export function sidebarFor(scope) {
	const book = buildBook(scope);
	const other = scopes().filter((s) => s !== scope);
	return [
		{ label: 'Home', link: '/' },
		{ label: `${scopeName(scope)} rulebook`, link: `/${scope}/` },
		{
			label: 'Articles',
			items: book.articles.map((a) => ({
				label: `${a.num}. ${a.title}`,
				link: `/${scope}/${a.id}/`,
			})),
		},
		{
			label: 'Review',
			items: [
				{ label: 'Differences from official text', link: `/${scope}/differences/` },
				{ label: 'Open questions', link: `/${scope}/questions/` },
				{ label: 'Interpretations', link: `/${scope}/interpretations/` },
				{ label: 'Number finder (old to new)', link: `/${scope}/concordance/` },
			],
		},
		{
			label: 'Reference',
			items: [
				{ label: 'Glossary', link: '/glossary/' },
				{ label: 'Source documents', link: '/sources/' },
				{ label: 'About this prototype', link: '/about/' },
				{ label: 'Accessibility', link: '/accessibility/' },
			],
		},
		...other.map((s) => ({ label: `Switch to ${scopeName(s)} rulebook`, link: `/${s}/` })),
	];
}
