<div align="center">

<img src="assets/diet-icon-light.svg" width="84" height="84" alt="DSH Diet">

# DSH Diet

**Small steps, lasting change.**

A private check-in calendar and weight tracker in the DeepSeek Harness sidebar.

</div>

## Features

- **Check-in calendar** — Mark today or catch up on past days; view monthly and total counts without losing past check-ins.
- **Weight trends** — Log and edit morning and evening weights separately. Compare like-for-like trends over 7, 30, or 90 days, or your full history. Earlier records count as evening measurements.
- **Weight goal** — Track progress from a fixed starting weight using morning, evening, or latest measurements. Toggle the target line on the chart.
- **Local-first data** — Store your records in local JSON files with atomic writes and backups; no account or cloud sync.
- **Fresh Green theme** — Light and dark colors follow the DSH theme.

## Installation

In DeepSeek Harness, open **Plugins → Add plugin** and select this `dsh-diet` folder as a **local directory**. The plugin adds a **Diet** entry to the sidebar. Keep the folder in place after installation: local installs link to its original location.

If you are using a DSH agent with plugin-management access, you can instead ask it to install the bundle from this folder's absolute path. Installing is separate from running the tests; no build step is required.

## Your data

| Platform | Data directory |
| --- | --- |
| macOS | `~/Library/Application Support/dsh-diet/data/` |
| Windows | `%APPDATA%\dsh-diet\data\` |
| Linux | `$XDG_CONFIG_HOME/dsh-diet/data/` (defaults to `~/.config/dsh-diet/data/`) |

Your records live in `settings.json`, `checkins.json`, and `weights.json`. Uninstalling the plugin does not remove them. Before replacing a file, the store keeps a `*.bak` copy; damaged files are preserved as `*.corrupt-*`.

Dates use your local calendar (`YYYY-MM-DD`) and are not recalculated if your time zone changes. Future entries are disabled. Unreadable files and files from a newer schema block writes rather than silently clearing your data.
