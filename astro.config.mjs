// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

export default defineConfig({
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
