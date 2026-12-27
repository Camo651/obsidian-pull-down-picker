import type { App, Command, Menu, Workspace } from "obsidian";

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

export interface NavbarButton {
	state?: { onClick?: unknown };
	setOnClick?(onClick: unknown): void;
	setMenuVersion?(version: string | undefined): void;
	pick?(id: string): void;
}

export interface MobileNavbar {
	restoreNavigation?(): void;
	holdNavigation?(): void;
	createNewMenu?(): Menu;
	buttons?: { get?(role: string): NavbarButton | undefined };
}

export interface AndroidToolbar {
	fab?: { options?: Record<string, unknown>[] };
}

export interface NativeChrome {
	sources?: Map<string, NavbarButton>;
	requestPost?(): void;
	getAndroidToolbar?(...args: unknown[]): AndroidToolbar | null;
	getNativeButton?(
		id: string,
		button: { title: string; icon: string; enabled: boolean },
	): Record<string, unknown>;
}

export interface InternalApp extends Omit<App, "workspace"> {
	workspace: InternalWorkspace;
	commands: {
		commands: Record<string, Command>;
		findCommand(id: string): Command | undefined;
		executeCommandById(id: string): boolean;
	};
	vault: App["vault"] & { getConfig(key: string): unknown };
	mobileNavbar?: MobileNavbar;
	nativeChrome?: NativeChrome | null;
}

export function internals(app: App): InternalApp {
	return app as unknown as InternalApp;
}

export function obsidianPullCommand(app: App): string {
	const id = internals(app).vault.getConfig("mobilePullAction");
	return typeof id === "string" ? id : "";
}
