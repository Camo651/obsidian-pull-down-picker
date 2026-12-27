# Obsidian Quick Actions

An Obsidian mobile plugin for choosing what the pull-down gesture and the + button do.

## Pull-down commands

- **Pull down and let go** to run the starred command.
- **Pull down, then slide left or right** to move the bubble onto another command. Let go to run it.
- **Slide back up** before letting go to close the row without running anything.

The row fans out as you pull. If your finger starts near the edge of the screen, the steps get shorter so you can still reach the last command on that side.

## + button menu

Add your own commands to replace the list that the + button opens. While your list is empty, the + button works the way Obsidian made it.

## Settings

Both lists work the same way:

- **Add command** at the bottom picks a command, then an icon, then saves it.
- **Drag handle** changes the order.
- **Pencil** changes the command or its icon.
- **Star** (pull-down list only) makes that command the primary one. Commands above it sit on its left, and commands below it sit on its right.

The pull-down list holds up to nine commands. If you empty it, Obsidian's own pull-down command runs instead.

On iPhone, the plugin adds a **Quick capture** command, so you can keep Obsidian's capture option in your own + list.

## Install with BRAT

1. Install [BRAT](https://github.com/TfTHacker/obsidian42-brat).
2. Run **BRAT: Add a beta plugin for testing** and enter this repository's address.
3. Enable **Obsidian Quick Actions** in *Settings → Community plugins*.

Needs Obsidian 1.16 or later. The plugin relies on Obsidian's internal swipe event and + menu, so an Obsidian update could affect it. Its folder is called `pull-down-picker`, the name it was first released under.

## Development

`npm install`, then `npm run dev` to watch or `npm run build` for a release build.

To release, raise the version in `manifest.json`, `package.json` and `versions.json`, then push to `main`. GitHub Actions builds it and publishes the release.
