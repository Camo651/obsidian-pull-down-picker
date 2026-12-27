export const MAX_PULL_DOWN = 9;

export interface ActionCommand {
	id: string;
	icon?: string;
}

export interface PullDownCommand extends ActionCommand {
	primary?: boolean;
}

export interface QuickActionsSettings {
	pullDown: PullDownCommand[];
	newMenu: ActionCommand[];
}

type Raw = Record<string, unknown>;

function readCommands(raw: unknown): PullDownCommand[] {
	if (!Array.isArray(raw)) return [];
	return raw.flatMap((entry: unknown) => {
		if (!entry || typeof entry !== "object") return [];
		const { id, icon, primary } = entry as Raw;
		if (typeof id !== "string" || !id) return [];
		const command: PullDownCommand = { id };
		if (typeof icon === "string" && icon) command.icon = icon;
		if (primary === true) command.primary = true;
		return [command];
	});
}

function readFirstVersion(data: Raw, obsidianCommand: string): PullDownCommand[] {
	const primary = readCommands([data.primary])[0] ?? { id: obsidianCommand };
	return [
		...readCommands(data.left).reverse(),
		{ ...primary, primary: true },
		...readCommands(data.right),
	];
}

export function setPrimary(list: PullDownCommand[], index: number): void {
	list.forEach((command, i) => {
		if (i === index) command.primary = true;
		else delete command.primary;
	});
}

export function primaryIndex(list: PullDownCommand[]): number {
	return Math.max(0, list.findIndex((command) => command.primary));
}

export function removePullDown(list: PullDownCommand[], index: number): void {
	const primary = primaryIndex(list);
	list.splice(index, 1);
	const next = index < primary ? primary - 1 : Math.min(primary, list.length - 1);
	setPrimary(list, next);
}

export function readSettings(raw: unknown, obsidianCommand: string): QuickActionsSettings {
	const data = (raw && typeof raw === "object" ? raw : {}) as Raw;
	const fallback = obsidianCommand || "command-palette:open";
	let pullDown: PullDownCommand[];
	if (Array.isArray(data.pullDown)) pullDown = readCommands(data.pullDown);
	else if (data.primary) pullDown = readFirstVersion(data, fallback);
	else pullDown = readCommands([{ id: "switcher:open" }, { id: fallback, primary: true }, { id: "global-search:open" }]);
	pullDown = pullDown.slice(0, MAX_PULL_DOWN);
	setPrimary(pullDown, primaryIndex(pullDown));
	return { pullDown, newMenu: readCommands(data.newMenu).map(({ id, icon }) => (icon ? { id, icon } : { id })) };
}
