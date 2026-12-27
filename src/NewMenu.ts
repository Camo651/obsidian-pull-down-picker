import { Menu, type App } from "obsidian";
import { describeCommand, runCommand, splitName } from "./commands";
import { internals, type AndroidToolbar } from "./internals";
import type { ActionCommand } from "./settings";

const ANDROID_BUTTON = "navbar:new";
const ANDROID_OPTION = "quick-actions:";

export class NewMenu {
	private active = false;
	private openNewTab: unknown;

	constructor(
		private app: App,
		private getCommands: () => ActionCommand[],
	) {}

	attach(): () => void {
		const { mobileNavbar: navbar, nativeChrome } = internals(this.app);
		const createNewMenu = navbar?.createNewMenu;
		if (!navbar || !createNewMenu) return () => undefined;
		this.active = true;
		this.openNewTab = navbar.buttons?.get?.("new-tab")?.state?.onClick;

		const showMenu = (): Menu => {
			const commands = this.commands();
			return commands.length ? this.build(commands) : createNewMenu.call(navbar);
		};
		navbar.createNewMenu = showMenu;

		const getAndroidToolbar = nativeChrome?.getAndroidToolbar;
		const showToolbar = (...args: unknown[]): AndroidToolbar | null => {
			const toolbar = getAndroidToolbar?.apply(nativeChrome, args) ?? null;
			this.overrideAndroid(toolbar);
			return toolbar;
		};
		if (nativeChrome && getAndroidToolbar) nativeChrome.getAndroidToolbar = showToolbar;

		this.refresh();
		return () => {
			this.active = false;
			this.refresh();
			if (navbar.createNewMenu === showMenu) navbar.createNewMenu = createNewMenu;
			if (nativeChrome?.getAndroidToolbar === showToolbar) {
				nativeChrome.getAndroidToolbar = getAndroidToolbar;
			}
		};
	}

	refresh(): void {
		const { mobileNavbar, nativeChrome } = internals(this.app);
		const button = mobileNavbar?.buttons?.get?.("new-tab");
		const commands = this.commands();
		button?.setOnClick?.(commands.length ? undefined : this.openNewTab);
		button?.setMenuVersion?.(commands.length ? JSON.stringify(commands) : undefined);
		nativeChrome?.requestPost?.();
	}

	private commands(): ActionCommand[] {
		return this.active ? this.getCommands() : [];
	}

	private build(commands: ActionCommand[]): Menu {
		const menu = new Menu();
		for (const command of commands) {
			const info = describeCommand(this.app, command);
			menu.addItem((item) =>
				item
					.setTitle(splitName(info.name).short)
					.setIcon(info.icon)
					.setDisabled(!info.available)
					.onClick(() => runCommand(this.app, info)),
			);
		}
		return menu;
	}

	private overrideAndroid(toolbar: AndroidToolbar | null): void {
		const { nativeChrome } = internals(this.app);
		const commands = this.commands();
		const button = nativeChrome?.sources?.get(ANDROID_BUTTON);
		if (!commands.length || !toolbar?.fab?.options || !button || !nativeChrome?.getNativeButton) return;
		toolbar.fab.options = commands.map((command, index) => {
			const info = describeCommand(this.app, command);
			const title = splitName(info.name).short;
			const native = nativeChrome.getNativeButton?.(`${ANDROID_OPTION}${index}`, {
				title,
				icon: info.icon,
				enabled: true,
			});
			const { enabled: _enabled, menu: _menu, ...option } = native ?? {};
			return option;
		});
		button.pick = (id) => {
			const command = commands[Number(id.slice(ANDROID_OPTION.length))];
			if (command) runCommand(this.app, describeCommand(this.app, command));
		};
	}
}
