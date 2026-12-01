// @ts-check
import { existsSync, readFileSync } from 'node:fs';
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import mermaid from 'astro-mermaid';
import starlightLinksValidator from 'starlight-links-validator';
import starlightSidebarTopics from 'starlight-sidebar-topics';

// The sidebar is generated from projects.toml, so it always matches the synced pages.
const topicsFile = new URL('./src/generated/topics.json', import.meta.url);
if (!existsSync(topicsFile)) {
	throw new Error('No synced docs yet. Run `npm run sync` (or use `npm run dev` / `npm run build`).');
}
const topics = JSON.parse(readFileSync(topicsFile, 'utf8'));

export default defineConfig({
	site: 'https://almadon.dev',
	integrations: [
		// Must come before Starlight so it sees ```mermaid blocks first.
		mermaid({
			autoTheme: true,
			enableLog: false,
			// Mermaid wraps node text at 200px by default, which makes diagrams tall and thin.
			mermaidConfig: { flowchart: { wrappingWidth: 480, nodeSpacing: 24, rankSpacing: 32 } },
		}),
		starlight({
			title: 'almadon',
			description: 'Documentation for almadon projects.',
			social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/almadon' }],
			// Shiki has no Caddyfile grammar; nginx's is the closest match.
			expressiveCode: { shiki: { langAlias: { caddy: 'nginx' } } },
			customCss: ['./src/styles/custom.css'],
			plugins: [
				// One sidebar per project, with a switcher at the top. The home page has none.
				starlightSidebarTopics(topics, { exclude: ['/'] }),
				// Fails the build on a broken internal link or #anchor.
				starlightLinksValidator({ errorOnLocalLinks: false }),
			],
		}),
	],
});
