import { Notice, type App, type Command } from "obsidian";
import { internals } from "./internals";
import type { ActionCommand } from "./settings";

const FALLBACK_ICON = "lucide-zap";
const MISSING_ICON = "lucide-circle-help";

export interface CommandInfo {
	id: string;
	icon: string;
	name: string;
	exists: boolean;
	available: boolean;
}

function canRun(command: Command): boolean {
	if (!command.checkCallback) return true;
	try {
		return !!command.checkCallback(true);
	} catch {
		return false;
	}
}

export function splitName(name: string): { group: string; short: string } {
	const colon = name.indexOf(": ");
	if (colon < 0) return { group: "", short: name };
	return { group: name.slice(0, colon), short: name.slice(colon + 2) };
}

export function describeCommand(app: App, entry: ActionCommand): CommandInfo {
	const command = internals(app).commands.findCommand(entry.id);
	return {
		id: entry.id,
		icon: entry.icon || (command ? command.icon || FALLBACK_ICON : MISSING_ICON),
		name: command?.name ?? "Command not found",
		exists: !!command,
		available: !!command && canRun(command),
	};
}

export function runCommand(app: App, info: CommandInfo): void {
	if (!info.exists) {
		new Notice("This command no longer exists. Pick another one in Settings.");
		return;
	}
	if (!info.available) {
		new Notice(`"${info.name}" can't run here.`);
		return;
	}
	internals(app).commands.executeCommandById(info.id);
}
