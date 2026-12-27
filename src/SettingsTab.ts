import { PluginSettingTab, Setting, setIcon } from "obsidian";
import type PullDownPickerPlugin from "../main";
import { obsidianPullCommand } from "./internals";
import { CommandModal, IconModal } from "./modals";
import { MAX_PER_SIDE, type PickerCommand, type Side } from "./settings";

export class PullDownPickerSettingTab extends PluginSettingTab {
	constructor(private plugin: PullDownPickerPlugin) {
		super(plugin.app, plugin);
	}

	display(): void {
		this.containerEl.empty();
		this.renderPreview();
		this.renderPrimary();
		this.renderSide("left", "Left side", "Slide your finger left to reach these.");
		this.renderSide("right", "Right side", "Slide your finger right to reach these.");
	}

	private async save(): Promise<void> {
		await this.plugin.saveSettings();
		this.display();
	}

	private renderPreview(): void {
		const { primary, left, right } = this.plugin.settings;
		const row = this.containerEl.createDiv({ cls: "pdp-preview" });
		const tray = row.createDiv({ cls: "pdp-preview-tray" });
		const add = (entry: PickerCommand, isPrimary = false) => {
			const item = this.plugin.controller.describe(entry);
			const el = tray.createDiv({ cls: "pdp-preview-icon", attr: { "aria-label": item.name } });
			el.toggleClass("is-primary", isPrimary);
			setIcon(el, item.icon);
		};
		[...left].reverse().forEach((entry) => add(entry));
		add({ ...primary, id: primary.id || obsidianPullCommand(this.app) }, true);
		right.forEach((entry) => add(entry));
	}

	private renderPrimary(): void {
		const { primary } = this.plugin.settings;
		const inherited = obsidianPullCommand(this.app);
		const item = this.plugin.controller.describe({ ...primary, id: primary.id || inherited });
		const setting = new Setting(this.containerEl).setName("Primary command");
		if (primary.id) {
			setting.setDesc(item.name);
		} else if (inherited) {
			setting.setDesc(`${item.name} (this device's own Pull-down command in Settings → Interface)`);
		} else {
			setting.setDesc("Pulling down is turned off in Settings → Interface. Pick a command to use it here.");
		}
		this.addIconButton(setting, primary, item.icon);
		setting.addButton((button) =>
			button.setButtonText("Choose").onClick(() =>
				new CommandModal(this.app, (id) => {
					this.plugin.settings.primary = { id };
					void this.save();
				}).open(),
			),
		);
		if (primary.id) {
			setting.addExtraButton((button) =>
				button
					.setIcon("lucide-rotate-ccw")
					.setTooltip("Use Obsidian's own Pull-down command")
					.onClick(() => {
						this.plugin.settings.primary = { id: "" };
						void this.save();
					}),
			);
		}
	}

	private renderSide(side: Side, title: string, hint: string): void {
		const list = this.plugin.settings[side];
		new Setting(this.containerEl)
			.setName(title)
			.setDesc(`${hint} The first one sits closest to the primary command. Up to ${MAX_PER_SIDE}.`)
			.setHeading()
			.addButton((button) =>
				button
					.setButtonText("Add")
					.setDisabled(list.length >= MAX_PER_SIDE)
					.onClick(() =>
						new CommandModal(this.app, (id) => {
							list.push({ id });
							void this.save();
						}).open(),
					),
			);
		list.forEach((entry, index) => this.renderEntry(list, entry, index));
	}

	private renderEntry(list: PickerCommand[], entry: PickerCommand, index: number): void {
		const item = this.plugin.controller.describe(entry);
		const setting = new Setting(this.containerEl).setName(item.name);
		this.addIconButton(setting, entry, item.icon);
		const swap = (other: number) => {
			[list[index], list[other]] = [list[other], list[index]];
			void this.save();
		};
		setting
			.addExtraButton((button) =>
				button
					.setIcon("lucide-arrow-up")
					.setTooltip("Closer to the primary command")
					.setDisabled(index === 0)
					.onClick(() => swap(index - 1)),
			)
			.addExtraButton((button) =>
				button
					.setIcon("lucide-arrow-down")
					.setTooltip("Further from the primary command")
					.setDisabled(index === list.length - 1)
					.onClick(() => swap(index + 1)),
			)
			.addExtraButton((button) =>
				button
					.setIcon("lucide-trash-2")
					.setTooltip("Remove")
					.onClick(() => {
						list.splice(index, 1);
						void this.save();
					}),
			);
	}

	private addIconButton(setting: Setting, entry: PickerCommand, icon: string): void {
		setting.addExtraButton((button) =>
			button
				.setIcon(icon)
				.setTooltip("Change icon")
				.onClick(() =>
					new IconModal(this.app, (chosen) => {
						if (chosen) entry.icon = chosen;
						else delete entry.icon;
						void this.save();
					}).open(),
				),
		);
	}
}
