# Clear Tree

Clear Tree displays a RemNote outline as a horizontal tree in place. Titles stay on one line, and wider trees scroll horizontally.

## Usage

1. Focus the parent Rem in the document.
2. Run **Inline Tree** by typing `/Inline Tree`. The command label includes the Korean text for “toggle tree.”
3. Read the horizontal diagram. Scroll sideways for long branches. Click a label to open a matching body section in the same document. A second click in a double-click does not trigger another jump. All loaded branches remain visible.
4. Use **×** above the diagram to restore the outline.

## Jump to Matching Section

In the original editable outline, place the cursor on a heading and run **Jump to Matching Section** from the command menu. This command works independently of Inline Tree. It searches the same document for a matching heading with children. Parent titles help distinguish duplicates. If the result is missing or ambiguous, the command displays a message and leaves the current note open.

## Installation

Version 1.0.2 is a private build with direct diagram navigation. Mobile loading is enabled. Physical device testing is pending.

## Permissions and data handling

Clear Tree requests `All / ReadCreateModify` to read the outline, register inline views and migrate legacy Clear Tree tags, and collapse or expand the original outline. The implementation preserves note text, hierarchy, order, and flashcard content.

- Note data stays in RemNote. The plugin does not send it to external services, use analytics, or fetch external content.
- Local plugin storage records active root IDs and the portal ID associated with a transformed root.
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

## Local packaging

Keep the public GitHub URL in `public/manifest.json` and set `unlisted: true` for an unlisted release.

```sh
pnpm run check-types
pnpm test
pnpm run build
pnpm run package:zip
```

Keep this private build separate from the display-only review package.

## Verification

Tests cover tree loading, layout limits, title matching and the separate command using a simulated document. Live RemNote testing of this version is pending.

## License

MIT. See [LICENSE](LICENSE) for the original notices from the RemNote React plugin template.
