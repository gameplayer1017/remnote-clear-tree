# Clear Tree

Clear Tree displays a RemNote outline as a horizontal tree in place. Titles stay on one line, and wider trees scroll horizontally.

## Usage

1. Focus the parent Rem in the document.
2. Run **Inline Tree** by typing `/Inline Tree`. The command label includes the Korean text for “toggle tree.”
3. Click a branch once to collapse or expand it. The action waits about 200 ms to allow a double-click.
4. Double-click a branch or click a leaf once to open the corresponding note.
5. Run **Inline Tree** on the parent again to restore the editable outline.

If your document has an overview tree and separate body sections, Clear Tree looks for matching titles with content within that document. A matching section number alone is insufficient. For branches, it prefers body headings under the same parent as the overview. If duplicate titles remain ambiguous after comparing parent headings and available content, it opens the original item.

## Installation

Version 1.0.0 was submitted for review as an unlisted plugin. After approval, install it from its [RemNote plugin page](https://www.remnote.com/plugins/sanghyun-clear-tree). Unlisted plugins are hidden from marketplace search and are accessible through their installation links.

RemNote hosts the approved release, including its mobile assets. If you currently use the localhost development install, switch to the hosted release after approval. Mobile loading is enabled in the manifest. The tree layout was checked in narrow browser viewports, and testing in the RemNote apps on physical iOS and Android devices is pending.

- [Unlisted plugins](https://plugins.remnote.com/advanced/unlisted_plugins)
- [Submitting plugins](https://plugins.remnote.com/advanced/submitting_plugins)

## Permissions and data handling

Clear Tree requests `All / ReadCreateModify` to read the outline, manage the power-up that marks a tree, and collapse or expand the original outline. The implementation preserves note text, hierarchy, order, and flashcard content.

- Note data stays in RemNote. The plugin does not send it to external services, use analytics, or fetch external content.
- Local plugin storage records the portal ID associated with a transformed root.
- The tree renders in RemNote's `UnderRemEditor` widget. Host CSS is scoped to the parent Rem and is cleared when the widget is removed.

## Limits and recovery

- Trees display up to 1,000 items and 30 levels. Heading lookup checks up to 1,500 candidates within the current document.
- Rich content such as images and formulas may appear as text placeholders. If the SDK cannot convert a title, Clear Tree uses a plain-text fallback.
- The plugin targets standard Rems in the document body. Table cells and portal layouts have limited test coverage.
- Restoring an outline expands the parent's immediate children and preserves the collapse state of deeper items. If an outline remains collapsed after disabling the plugin, expand it using the parent bullet.

## Development

Use Node.js 18 or later and pnpm.

```sh
pnpm install --frozen-lockfile
pnpm run check-types
pnpm test
pnpm run build
pnpm run dev
```

In RemNote, go to **Settings → Plugins → Build → Develop from localhost** and enter `http://localhost:8080`. For a production build, `python3 serve.py` serves the built `dist/` directory on `127.0.0.1:8080`. Run the build first when starting from a source checkout.

On macOS, the optional LaunchAgent installer can start the loopback server at login and restart it after exit. Run the dry run to see the installation paths, then install if needed.

```sh
python3 scripts/install-local-server.py --dry-run
python3 scripts/install-local-server.py --install
```

## Packaging for review

Keep the public GitHub URL in `public/manifest.json` and set `unlisted: true` for an unlisted release.

```sh
pnpm run check-types
pnpm test
pnpm run build
pnpm run package:zip
```

Submit the generated `PluginZip.zip` using **Settings → Plugins → Build → Upload plugin** in RemNote.

## Verification

Automated checks cover hierarchy ordering, cycles, missing nodes, depth and item limits, long labels, rich-text fallback, and duplicate heading matching. Inline rendering and an example of opening a matching body section were verified in RemNote Desktop.

## License

MIT. See [LICENSE](LICENSE) for the original notices from the RemNote React plugin template.
