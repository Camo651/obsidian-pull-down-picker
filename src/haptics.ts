const TICK_MS = 4;
const ARM_MS = 100;

export function tick(): void {
	navigator.vibrate?.(TICK_MS);
}

export function thud(): void {
	navigator.vibrate?.(ARM_MS);
}
