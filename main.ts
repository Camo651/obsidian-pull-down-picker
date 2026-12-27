import { Plugin } from "obsidian";
import { PullController } from "./src/PullController";
import { PullDownPickerSettingTab } from "./src/SettingsTab";
import { readSettings, type PickerSettings } from "./src/settings";

export default class PullDownPickerPlugin extends Plugin {
	settings!: PickerSettings;
	controller!: PullController;

	async onload(): Promise<void> {
		this.settings = readSettings(await this.loadData());
		this.controller = new PullController(this.app, () => this.settings);
		this.register(this.controller.attach());
		this.addSettingTab(new PullDownPickerSettingTab(this));
	}

	async onExternalSettingsChange(): Promise<void> {
		this.settings = readSettings(await this.loadData());
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}
}
