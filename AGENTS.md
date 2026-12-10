# DSH Diet — agent guide

This is a local-first DeepSeek Harness plugin. Keep changes focused on this package; do not modify the DSH profile or install/enable the bundle unless the user explicitly requests it.

## Project map

- `package.json`: ESM package, DSH bundle/client declarations, and `npm test`.
- `cordis.patch.yml`: inserts the Host plugin row.
- `index.js`: Host-side JSON persistence and authenticated `/api/diet` route.
- `client.js`: Web sidebar entry, main panel, UI, and translations.
- `shared/date.js`, `shared/store.js`: date and data-contract helpers shared with tests.
- `locale/`, `docs/`, `assets/`, `icon.svg`: plugin metadata and artwork.
- `tests/store.test.mjs`: store, API, and persistence regression tests.

## Invariants

- User data is local: `settings.json`, `checkins.json`, and `weights.json` under the platform-specific `dsh-diet/data/` directory. Never clear or overwrite existing records as a fallback for an unreadable file or newer schema.
- Preserve serialized and atomic writes, backups, corruption recovery, and the current schema contract. Update tests when changing persistence or API behavior.
- Date keys are local `YYYY-MM-DD`; future entries are disallowed. One check-in and at most one weight record exist per date; weights are positive kg values with at most one decimal place.
- Keep UI strings consistent between Chinese and English. Avoid relying on a network service for the feature.
- Keep `package.json` exports and packaged `files` in sync when adding runtime assets.

## Workflow

1. Read the relevant implementation and tests before editing.
2. Make the smallest coherent change; preserve user data and backward compatibility.
3. Run `npm test` and report failures honestly. For UI changes, also verify the installed page when browser access is available; tests alone do not prove rendered behavior.
4. Keep the README short and user-facing. Do not leave temporary probes or generated artifacts in the project.

To install manually, use DeepSeek Harness **Plugins → Add plugin** and choose this folder as a local directory. Local installations link to this folder, so do not move it afterward. Installing into a DSH profile is a separate, user-authorized action.
