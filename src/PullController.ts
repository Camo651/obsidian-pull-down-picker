import { Notice, type App, type Command } from "obsidian";
import { internals, obsidianPullCommand, type SwipeEvent } from "./internals";
import { PickerOverlay, spacingFor, type PickerItem } from "./PickerOverlay";
import { PullGesture } from "./PullGesture";
import { thud, tick } from "./haptics";
import type { PickerCommand, PickerSettings } from "./settings";

const FALLBACK_ICON = "lucide-zap";
const MISSING_ICON = "lucide-circle-help";

function canRun(command: Command): boolean {
	if (!command.checkCallback) return true;
	try {
		return !!command.checkCallback(true);
	} catch {
		return false;
	}
}

export class PullController {
	private overlay: PickerOverlay | null = null;

	constructor(
		private app: App,
		private getSettings: () => PickerSettings,
	) {}

	attach(): () => void {
		const { workspace } = internals(this.app);
		const original = workspace.trigger;
		let active = true;
		const take = (event: SwipeEvent) => this.take(event);
		const patched = function (this: unknown, name: string, ...data: unknown[]): void {
			if (active && name === "swipe" && take(data[0] as SwipeEvent)) return;
			original.call(workspace, name, ...data);
		};
		workspace.trigger = patched;
		return () => {
			active = false;
			if (workspace.trigger === patched) workspace.trigger = original;
			this.overlay?.remove();
			this.overlay = null;
		};
	}

	describe(entry: PickerCommand): PickerItem {
		const command = internals(this.app).commands.findCommand(entry.id);
		return {
			id: entry.id,
			icon: entry.icon || (command ? command.icon || FALLBACK_ICON : MISSING_ICON),
			name: command?.name ?? "Command not found",
			available: !!command && canRun(command),
		};
	}

	private take(event: SwipeEvent): boolean {
		const app = internals(this.app);
		const { workspace } = app;
		if (!workspace.layoutReady || event.points !== 1 || event.direction !== "y") return false;
		if (event.y < event.startY || !workspace.rootSplit.containerEl.contains(event.targetEl)) {
			return false;
		}

		const { primary, left, right } = this.getSettings();
		if (!primary.id && !primary.icon && !left.length && !right.length) return false;
		const primaryId = primary.id || obsidianPullCommand(this.app);
		if (!primaryId) return false;
		const view = workspace.getSwipedLeaf?.(event.targetEl)?.view;
		if (!view) return false;

		const items = new Map<number, PickerItem>();
		items.set(0, this.describe({ ...primary, id: primaryId }));
		left.forEach((entry, i) => items.set(-i - 1, this.describe(entry)));
		right.forEach((entry, i) => items.set(i + 1, this.describe(entry)));

		app.mobileNavbar?.restoreNavigation?.();
		app.mobileNavbar?.holdNavigation?.();

		const bounds = view.containerEl.getBoundingClientRect();
		const header = view.headerEl?.offsetHeight ? view.headerEl.getBoundingClientRect() : null;
		const spacing = spacingFor(bounds.width, left.length, right.length);
		const gesture = new PullGesture(event.startY, event.x, event.y, {
			left: left.length,
			right: right.length,
			spacing,
			screenWidth: window.innerWidth,
		});
		this.overlay?.remove();
		const overlay = new PickerOverlay(
			items,
			left.length,
			right.length,
			spacing,
			{ top: header?.bottom ?? bounds.top, left: bounds.left, width: bounds.width },
			gesture,
		);
		this.overlay = overlay;

		event.registerCallback({
			move: (x, y) => {
				const change = gesture.move(x, y);
				if (change === "armed") thud();
				if (change === "moved") tick();
				overlay.update();
			},
			cancel: () => overlay.leave(false),
			finish: () => {
				overlay.leave(gesture.armed);
				const item = gesture.armed ? items.get(gesture.index) : undefined;
				if (!item) return;
				this.holdScrollbar(view.containerEl);
				this.run(item);
			},
		});
		return true;
	}

	private run(item: PickerItem): void {
		const { commands } = internals(this.app);
		if (!commands.findCommand(item.id)) {
			new Notice("This pull-down command no longer exists. Pick another one in Settings.");
			return;
		}
		if (!item.available) {
			new Notice(`"${item.name}" can't run here.`);
			return;
		}
		commands.executeCommandById(item.id);
	}

	private holdScrollbar(el: HTMLElement): void {
		el.addClass("is-pulled");
		const watch = new AbortController();
		const release = () => {
			el.removeClass("is-pulled");
			watch.abort();
		};
		for (const type of ["touchstart", "wheel"]) {
			el.doc.addEventListener(type, release, {
				capture: true,
				passive: true,
				signal: watch.signal,
			});
		}
	}
}
