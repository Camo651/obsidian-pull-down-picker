# Pull-down Picker

An Obsidian mobile plugin that turns the pull-down command into a row of commands. Pull down on a note, slide your finger sideways to pick one, and let go to run it.

## How it works

- **Pull down and let go** to run the primary command, the same as Obsidian does by itself.
- **Pull down, then slide left or right** to move the bubble onto another command. Let go to run it.
- **Slide back up** before letting go to close the row without running anything.

The row fans out as you pull. If your finger starts near the edge of the screen, the steps get shorter so you can still reach the last command on that side.

## Settings

| Setting | What it does |
| --- | --- |
| **Primary command** | Runs when you don't slide sideways. Until you choose one, it follows Obsidian's own *Settings → Interface → Pull-down command*. |
| **Left side** / **Right side** | Up to four commands each. The first one sits closest to the primary command. |

Tap a command's icon in the settings to give it a different one.

If both sides are empty and you haven't changed the primary command, the plugin steps aside and Obsidian's own pull-down runs.

## Install with BRAT

1. Install [BRAT](https://github.com/TfTHacker/obsidian42-brat).
2. Run **BRAT: Add a beta plugin for testing** and enter `Camo651/obsidian-pull-down-picker`.
3. Enable **Pull-down Picker** in *Settings → Community plugins*.

Needs Obsidian 1.16 or later. The plugin relies on Obsidian's internal swipe event, so an Obsidian update could affect it.

## Development

`npm install`, then `npm run dev` to watch or `npm run build` for a release build.

To release, raise the version in `manifest.json`, `package.json` and `versions.json`, then push to `main`. GitHub Actions builds it and publishes the release.
