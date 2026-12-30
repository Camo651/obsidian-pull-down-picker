import type { App } from "obsidian";
import { describeCommand, runCommand, type CommandInfo } from "./commands";
import { thud, tick } from "obsidian-ui-kit/dom";
import { internals, type SwipeEvent } from "./internals";
import { PullGesture } from "./PullGesture";
import { PullOverlay, layOutRow } from "./PullOverlay";
import { primaryIndex, type PullDownCommand } from "./settings";

export class PullController {
	private overlay: PullOverlay | null = null;

	constructor(
		private app: App,
		private getCommands: () => PullDownCommand[],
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

	private take(event: SwipeEvent): boolean {
		const app = internals(this.app);
		const { workspace } = app;
		if (!workspace.layoutReady || event.points !== 1 || event.direction !== "y") return false;
		if (event.y < event.startY || !workspace.rootSplit.containerEl.contains(event.targetEl)) {
			return false;
		}

		const commands = this.getCommands();
		if (!commands.length) return false;
		const view = workspace.getSwipedLeaf?.(event.targetEl)?.view;
		if (!view) return false;

		const left = primaryIndex(commands);
		const right = commands.length - 1 - left;
		const items = new Map<number, CommandInfo>();
		commands.forEach((command, i) => items.set(i - left, describeCommand(this.app, command)));

		app.mobileNavbar?.restoreNavigation?.();
		app.mobileNavbar?.holdNavigation?.();

		const bounds = view.containerEl.getBoundingClientRect();
		const header = view.headerEl?.offsetHeight ? view.headerEl.getBoundingClientRect() : null;
		const row = layOutRow(bounds.width, left, right);
		const gesture = new PullGesture(event.startY, event.x, event.y, {
			left,
			right,
			spacing: row.spacing,
			screenWidth: window.innerWidth,
		});
		this.overlay?.remove();
		const overlay = new PullOverlay(
			items,
			left,
			right,
			row,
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
				runCommand(this.app, item);
			},
		});
		return true;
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
