import type { App, Command, Workspace } from "obsidian";

export interface SwipeCallbacks {
	move(x: number, y: number, evt: TouchEvent): void;
	cancel(): void;
	finish(x: number, y: number, projected: number, velocity: number): void;
}

export interface SwipeEvent {
	points: number;
	targetEl: Element;
	startX: number;
	startY: number;
	x: number;
	y: number;
	direction: "x" | "y";
	registerCallback(callbacks: SwipeCallbacks): void;
}

interface SwipedView {
	containerEl: HTMLElement;
	headerEl?: HTMLElement;
}

export interface InternalWorkspace extends Omit<Workspace, "trigger" | "rootSplit"> {
	rootSplit: Workspace["rootSplit"] & { containerEl: HTMLElement };
	trigger(name: string, ...data: unknown[]): void;
	getSwipedLeaf?(target: Element): { view?: SwipedView } | null;
}

export interface InternalApp extends Omit<App, "workspace"> {
	workspace: InternalWorkspace;
	commands: {
		commands: Record<string, Command>;
		findCommand(id: string): Command | undefined;
		executeCommandById(id: string): boolean;
	};
	vault: App["vault"] & { getConfig(key: string): unknown };
	mobileNavbar?: {
		restoreNavigation?(): void;
		holdNavigation?(): void;
	};
}

export function internals(app: App): InternalApp {
	return app as unknown as InternalApp;
}

export function obsidianPullCommand(app: App): string {
	const id = internals(app).vault.getConfig("mobilePullAction");
	return typeof id === "string" ? id : "";
}
