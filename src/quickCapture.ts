interface QuickCapture {
	open?(): unknown;
}

interface Capacitor {
	isPluginAvailable?(name: string): boolean;
	Plugins?: { QuickCapture?: QuickCapture };
}

export function quickCapture(): QuickCapture | null {
	const { Capacitor: capacitor } = window as unknown as { Capacitor?: Capacitor };
	if (!capacitor?.isPluginAvailable?.("QuickCapture")) return null;
	const plugin = capacitor.Plugins?.QuickCapture;
	return typeof plugin?.open === "function" ? plugin : null;
}
