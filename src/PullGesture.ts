const ARM_DISTANCE = 120;
const CLOSE_DISTANCE = 70;
const EDGE_MARGIN = 16;
const MIN_STEP = 14;
const SWITCH_AT = 0.6;
const DRIFT_RATIO = 0.6;
const MAGNET = 0.25;

export interface PullLayout {
	left: number;
	right: number;
	spacing: number;
	screenWidth: number;
}

export type PullChange = "armed" | "closed" | "moved" | null;

export class PullGesture {
	armed = false;
	index = 0;
	position = 0;
	progress = 0;

	private anchorX: number;
	private lastX: number;
	private lastY: number;
	private firstY: number;

	constructor(
		private startY: number,
		x: number,
		y: number,
		private layout: PullLayout,
	) {
		this.anchorX = this.lastX = x;
		this.firstY = this.lastY = y;
	}

	move(x: number, y: number): PullChange {
		const pulled = y - this.startY;
		const change = this.armed ? this.slide(x, y, pulled) : this.pull(x, y, pulled);
		this.lastX = x;
		this.lastY = y;
		return change;
	}

	private pull(x: number, y: number, pulled: number): PullChange {
		const remaining = this.startY + ARM_DISTANCE - this.firstY;
		const ratio = remaining > 0 ? (y - this.firstY) / remaining : 1;
		this.progress = Math.min(1, Math.max(0, ratio));
		if (pulled < ARM_DISTANCE) return null;
		this.armed = true;
		this.progress = 1;
		this.anchorX = x;
		return "armed";
	}

	private slide(x: number, y: number, pulled: number): PullChange {
		if (pulled < CLOSE_DISTANCE) {
			this.armed = false;
			this.index = 0;
			this.position = 0;
			this.pull(x, y, pulled);
			return "closed";
		}
		const dx = x - this.lastX;
		const dy = y - this.lastY;
		if (this.index === 0 && dy > 0 && Math.abs(dx) < dy * DRIFT_RATIO) this.anchorX += dx;

		const { left, right } = this.layout;
		const travelled = x - this.anchorX;
		const units = travelled / this.stepFor(travelled < 0 ? "left" : "right");
		const offset = Math.min(right, Math.max(-left, units));
		const before = this.index;
		if (Math.abs(offset - this.index) > SWITCH_AT) this.index = Math.round(offset);
		this.position = this.index + (offset - this.index) * MAGNET;
		return this.index === before ? null : "moved";
	}

	private stepFor(side: "left" | "right"): number {
		const { left, right, spacing, screenWidth } = this.layout;
		const count = side === "left" ? left : right;
		if (!count) return spacing;
		const room = (side === "left" ? this.anchorX : screenWidth - this.anchorX) - EDGE_MARGIN;
		return Math.max(MIN_STEP, Math.min(spacing, room / count));
	}
}
