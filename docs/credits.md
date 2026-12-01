# Credits

This site is mostly glue around other people's software, and this page names it and says what it is used for. Versions are from the lockfile on 2026-12-01, and licences are as reported by the npm registry for those versions. No licence file was read, so **VERIFY** before distributing anything built on this.

| Component | Used for | Licence |
|---|---|---|
| [Astro](https://github.com/withastro/astro) 7.4 | The site framework and build | MIT |
| [Starlight](https://github.com/withastro/starlight) 0.43 | The documentation theme, search and navigation | MIT |
| [Pagefind](https://github.com/CloudCannon/pagefind) 1.6 | Search index, built into Starlight | MIT |
| [starlight-sidebar-topics](https://github.com/HiDeoo/starlight-sidebar-topics) 0.9 | One sidebar per project, with a switcher | MIT |
| [starlight-links-validator](https://github.com/HiDeoo/starlight-links-validator) 0.27 | Fails the build on a broken link or anchor | MIT |
| [astro-mermaid](https://github.com/joesaby/astro-mermaid) 2.2, [Mermaid](https://github.com/mermaid-js/mermaid) 12.4 | Diagrams, drawn in the browser | MIT |
| [unified](https://github.com/unifiedjs/unified), [remark-parse](https://github.com/remarkjs/remark), [remark-gfm](https://github.com/remarkjs/remark-gfm), [unist-util-visit](https://github.com/syntax-tree/unist-util-visit) | Reading Markdown in the conversion step | MIT |
| [smol-toml](https://github.com/squirrelchat/smol-toml) 1.9 | Reading `projects.toml` | BSD-3-Clause |
| [github-slugger](https://github.com/Flet/github-slugger) 2.0 | Heading anchors the way GitHub makes them | ISC |
| [sharp](https://github.com/lovell/sharp) 0.35 | Image handling in Astro's build | Apache-2.0 |
| [GitHub Pages](https://pages.github.com) and [GitHub Actions](https://github.com/features/actions) | Hosting and deployment (services) | Terms of service |

**Passed over:** [Zensical](https://zensical.org) and [Material for MkDocs](https://squidfunk.github.io/mkdocs-material/) (decision 1); an Astro content loader in place of the sync script (decision 2).
