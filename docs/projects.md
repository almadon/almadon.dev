# Adding a project

Everything about what the site publishes is in `projects.toml`, one `[[project]]` block per repository. The file's own comments are the short version of this page. A project's pages come from its repository on GitHub, so the repository has to be public.

## The keys

| Key | Meaning |
|---|---|
| `slug` | The project's path on the site, such as `novak`. It may be nested (`consigliere/fleet-repo`). |
| `label` | The name in the project switcher and the sidebar. |
| `repo` | `owner/name` on GitHub. |
| `ref` | The branch to publish, normally `main`. |
| `icon` | A [Starlight icon](https://starlight.astro.build/reference/icons/) for the switcher. Leave it out for a nested project. |
| `parent` | Show this project as a group inside another project's sidebar, instead of in the switcher. |
| `home` | The page at the project's root, in place of its `README.md`. The README then is not published. While the repo has no such file, the README is used, so this site and the repo can change in either order. |
| `include` | Globs of Markdown files to publish. `*` stays inside one folder and `**` crosses folders. |
| `exclude` | Globs removed from `include`. |
| `nav` | The sidebar groups, in order. |
| `diagrams` | SVG files to show as a Mermaid copy instead. See below. |

## The sidebar

Each `nav` entry is a group with an optional `label`, optional `collapsed`, and a list of `pages`. A page is a path, a glob, or `{ path = "...", label = "..." }` to override its title, which otherwise comes from the file's first heading. A group without a label puts its pages at the top level, and `@home` means the project's root page. A file that is published but not listed lands in a "More" group, so a new document is never silently missing. A path that is listed but not published prints a warning.

## Diagrams

```toml
[project.diagrams]
"docs/images/layers.svg" = { mermaid = "diagrams/consigliere-layers.mmd", sha256 = "60dc1d033729" }
```

Where a page shows that SVG on its own, the site shows the Mermaid file instead. `sha256` is the start of the SVG's checksum. When the original changes, the sync warns and prints the new checksum: redraw the Mermaid file, then update the value. A diagram that no page shows any more also warns.

## After adding one

Add a card to `src/content/docs/index.mdx`, run `npm run build`, and look at the new project in `npm run preview`. The build fails on a broken link, which is usually a link in the source repo that points at a file the project does not publish. Add the file to `include` or fix the link there.
