export const MAX_PER_SIDE = 4;

export interface PickerCommand {
	id: string;
	icon?: string;
}

export interface PickerSettings {
	primary: PickerCommand;
	left: PickerCommand[];
	right: PickerCommand[];
}

export type Side = "left" | "right";

function readCommand(raw: unknown): PickerCommand | null {
	if (!raw || typeof raw !== "object") return null;
	const { id, icon } = raw as Record<string, unknown>;
	if (typeof id !== "string") return null;
	return typeof icon === "string" && icon ? { id, icon } : { id };
}

function readSide(raw: unknown, fallback: PickerCommand[]): PickerCommand[] {
	if (!Array.isArray(raw)) return fallback;
	return raw
		.map(readCommand)
		.filter((c): c is PickerCommand => !!c && c.id !== "")
		.slice(0, MAX_PER_SIDE);
}

export function readSettings(raw: unknown): PickerSettings {
	const data = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
	return {
		primary: readCommand(data.primary) ?? { id: "" },
		left: readSide(data.left, [{ id: "switcher:open" }]),
		right: readSide(data.right, [{ id: "command-palette:open" }]),
	};
}
