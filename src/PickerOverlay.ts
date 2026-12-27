import { setIcon } from "obsidian";
import type { PullGesture } from "./PullGesture";

const SIZE = 44;
const MAX_SPACING = 54;
const SIDE_MARGIN = 12;
const FAN_START = 0.3;
const FOLLOW_MS = 40;
const LEAVE_MS = 180;

export interface PickerItem {
	id: string;
	icon: string;
	name: string;
	available: boolean;
}

export interface PickerPlacement {
	top: number;
	left: number;
	width: number;
}

export function spacingFor(width: number, left: number, right: number): number {
	const room = width / 2 - SIDE_MARGIN - SIZE / 2;
	return Math.min(MAX_SPACING, room / Math.max(1, left, right));
}

function fanFor(progress: number): number {
	const t = Math.min(1, Math.max(0, (progress - FAN_START) / (1 - FAN_START)));
	return t * t * (3 - 2 * t);
}

export class PickerOverlay {
	private rootEl: HTMLElement;
	private trayEl: HTMLElement;
	private bubbleEl: HTMLElement;
	private labelEl: HTMLElement;
	private iconEls = new Map<number, HTMLElement>();
	private frame = 0;
	private lastFrame = 0;
	private fan = 0;
	private position = 0;
	private leaving = false;

	constructor(
		private items: Map<number, PickerItem>,
		private left: number,
		private right: number,
		private spacing: number,
		placement: PickerPlacement,
		private gesture: PullGesture,
	) {
		this.rootEl = document.body.createDiv({ cls: "pdp-root" });
		this.rootEl.setCssProps({
			"--pdp-top": `${placement.top}px`,
			"--pdp-center": `${placement.left + placement.width / 2}px`,
			"--pdp-width": `${placement.width}px`,
		});
		this.trayEl = this.rootEl.createDiv({ cls: "pdp-tray mod-raised" });
		this.bubbleEl = this.rootEl.createDiv({ cls: "pdp-bubble" });
		const svg = this.bubbleEl.createSvg("svg", {
			cls: "pdp-ring",
			attr: { viewBox: "0 0 44 44" },
		});
		svg.createSvg("circle", { attr: { cx: 22, cy: 22, r: 20.5, pathLength: 1 } });
		for (const [index, item] of items) {
			const el = this.rootEl.createDiv({ cls: "pdp-icon" });
			el.toggleClass("is-unavailable", !item.available);
			setIcon(el, item.icon);
			this.iconEls.set(index, el);
		}
		this.labelEl = this.rootEl.createDiv({ cls: "pdp-label mod-raised" });
		this.update();
		this.draw();
	}

	update(): void {
		const { armed, index, progress } = this.gesture;
		this.rootEl.toggleClass("is-armed", armed);
		this.rootEl.setCssProps({ "--pdp-progress": String(progress) });
		for (const [i, el] of this.iconEls) el.toggleClass("is-selected", armed && i === index);
		if (armed) this.labelEl.setText(this.items.get(index)?.name ?? "");
		if (!this.frame) {
			this.lastFrame = performance.now();
			this.frame = requestAnimationFrame(this.step);
		}
	}

	leave(ran: boolean): void {
		if (this.leaving) return;
		this.leaving = true;
		cancelAnimationFrame(this.frame);
		if (ran) {
			this.position = this.gesture.index;
			this.draw();
		}
		this.rootEl.addClass(ran ? "is-running" : "is-closing");
		window.setTimeout(() => this.remove(), LEAVE_MS);
	}

	remove(): void {
		cancelAnimationFrame(this.frame);
		this.rootEl.remove();
	}

	private step = (now: number): void => {
		this.frame = 0;
		const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		const follow = still ? 1 : 1 - Math.exp(-(now - this.lastFrame) / FOLLOW_MS);
		this.lastFrame = now;
		const fan = fanFor(this.gesture.progress);
		const { position } = this.gesture;
		this.fan += (fan - this.fan) * follow;
		this.position += (position - this.position) * follow;
		const settled =
			Math.abs(fan - this.fan) < 0.002 && Math.abs(position - this.position) < 0.002;
		if (settled) {
			this.fan = fan;
			this.position = position;
		} else {
			this.frame = requestAnimationFrame(this.step);
		}
		this.draw();
	};

	private draw(): void {
		const gap = this.spacing * this.fan;
		this.trayEl.setCssStyles({
			width: `${SIZE + (this.left + this.right) * gap}px`,
			transform: `translateX(${-this.left * gap - SIZE / 2}px)`,
		});
		this.bubbleEl.setCssStyles({
			transform: `translateX(${this.position * gap - SIZE / 2}px)`,
		});
		const shown = Math.max(0, (this.fan - 0.5) * 2);
		for (const [index, el] of this.iconEls) {
			const scale = index === 0 ? 1 : 0.4 + 0.6 * this.fan;
			el.setCssStyles({
				transform: `translateX(${index * gap - SIZE / 2}px) scale(${scale})`,
				opacity: index === 0 ? "" : String(shown),
			});
		}
	}
}
