// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// In the dev server, reload the browser whenever a rule file in content/ is saved.
const watchContent = {
	name: 'watch-rulebook-content',
	configureServer(server) {
		server.watcher.add('content');
		server.watcher.on('change', (file) => {
			if (file.includes('/content/') && file.endsWith('.yml')) server.ws.send({ type: 'full-reload' });
		});
	},
};

export default defineConfig({
	vite: { plugins: [watchContent] },
	site: 'https://school-archery-rulebook.github.io',
	base: '/prototype',
	trailingSlash: 'always',
	integrations: [
		starlight({
			title: 'Unofficial NASP® Rulebook Prototype',
			description:
				'An unofficial prototype of an online, living rulebook for NASP® archery tournaments, with Kentucky NASP® rules. Not an official NASP® or KyNASP® publication.',
			social: [
				{ icon: 'github', label: 'Source on GitHub', href: 'https://github.com/School-Archery-Rulebook/prototype' },
			],
			editLink: { baseUrl: 'https://github.com/School-Archery-Rulebook/prototype/edit/main/' },
			customCss: ['./src/styles/rulebook.css'],
			components: {
				Banner: './src/components/UnofficialBanner.astro',
				Search: './src/components/Search.astro',
			},
			sidebar: [
				{ label: 'Home', link: '/' },
				{ label: 'National rulebook', link: '/national/' },
				{ label: 'Kentucky rulebook', link: '/ky/' },
				{ label: 'About this prototype', link: '/about/' },
			],
			lastUpdated: false,
			pagination: false,
		}),
	],
});
