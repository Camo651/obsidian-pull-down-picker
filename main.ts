import { Plugin } from "obsidian";
import { obsidianPullCommand } from "./src/internals";
import { NewMenu } from "./src/NewMenu";
import { PullController } from "./src/PullController";
import { quickCapture } from "./src/quickCapture";
import { QuickActionsSettingTab } from "./src/SettingsTab";
import { readSettings, type QuickActionsSettings } from "./src/settings";

export default class QuickActionsPlugin extends Plugin {
	settings!: QuickActionsSettings;
	private newMenu!: NewMenu;

	async onload(): Promise<void> {
		await this.loadSettings();
		this.newMenu = new NewMenu(this.app, () => this.settings.newMenu);
		this.register(new PullController(this.app, () => this.settings.pullDown).attach());
		this.register(this.newMenu.attach());
		this.addCommand({
			id: "quick-capture",
			name: "Quick capture",
			icon: "lucide-zap",
			checkCallback: (checking) => {
				const capture = quickCapture();
				if (capture && !checking) void capture.open?.();
				return !!capture;
			},
		});
		this.addSettingTab(new QuickActionsSettingTab(this));
	}

	async onExternalSettingsChange(): Promise<void> {
		await this.loadSettings();
		this.newMenu.refresh();
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
		this.newMenu.refresh();
	}

	private async loadSettings(): Promise<void> {
		this.settings = readSettings(await this.loadData(), obsidianPullCommand(this.app));
	}
}
