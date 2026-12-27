import {
	Platform,
	PluginSettingTab,
	setIcon,
	type Setting,
	type SettingDefinitionItem,
	type SettingDefinitionList,
	type SettingDefinitionRender,
} from "obsidian";
import type QuickActionsPlugin from "../main";
import { CommandModal } from "./CommandModal";
import { describeCommand, splitName } from "./commands";
import { EditModal } from "./EditModal";
import {
	MAX_PULL_DOWN,
	primaryIndex,
	removePullDown,
	setPrimary,
	type ActionCommand,
} from "./settings";

interface CommandList {
	id: string;
	heading: string;
	emptyState: string;
	commands: ActionCommand[];
	max?: number;
	decorate?: (setting: Setting, index: number) => void;
	remove: (index: number) => void;
	added?: () => void;
}

export class QuickActionsSettingTab extends PluginSettingTab {
	constructor(private plugin: QuickActionsPlugin) {
		super(plugin.app, plugin);
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		const { pullDown, newMenu } = this.plugin.settings;
		return [
			{
				type: "group",
				id: "pull-down-preview",
				heading: "Pull-down commands",
				items: [
					{
						name: "Preview",
						desc: "Pull down and let go to run the starred command. Slide sideways for the others: the ones above the star sit on its left, the ones below on its right.",
						searchable: false,
						render: (setting) => this.renderPreview(setting),
					},
				],
			},
			...this.commandList({
				id: "pull-down",
				heading: "",
				emptyState: "No commands yet, so Obsidian's own pull-down command runs.",
				commands: pullDown,
				max: MAX_PULL_DOWN,
				decorate: (setting, index) => this.addStar(setting, index),
				remove: (index) => removePullDown(pullDown, index),
				added: () => setPrimary(pullDown, primaryIndex(pullDown)),
			}),
			...this.commandList({
				id: "new-menu",
				heading: "+ button menu",
				emptyState: "No commands yet, so the + button shows Obsidian's own list.",
				commands: newMenu,
				remove: (index) => newMenu.splice(index, 1),
			}),
		];
	}

	private async save(): Promise<void> {
		await this.plugin.saveSettings();
		this.update();
	}

	private commandList(list: CommandList): SettingDefinitionItem[] {
		const { commands } = list;
		const full = list.max !== undefined && commands.length >= list.max;
		const add = () =>
			new CommandModal(this.app, (id) =>
				new EditModal(this.app, "Add command", { id }, (command) => {
					commands.push(command);
					list.added?.();
					void this.save();
				}).open(),
			).open();
		const definition: SettingDefinitionList = {
			type: "list",
			id: list.id,
			heading: list.heading || undefined,
			cls: "oqa-list",
			emptyState: list.emptyState,
			items: commands.map((command, index) => this.commandRow(list, command, index)),
			onReorder: (from, to) => {
				commands.splice(to, 0, ...commands.splice(from, 1));
				void this.save();
			},
			onDelete: (index) => {
				list.remove(index);
				void this.save();
			},
		};
		if (full) return [definition];
		if (Platform.isMobile) return [{ ...definition, addItem: { name: "Add command", action: add } }];
		const addRow: SettingDefinitionRender = {
			name: "Add command",
			id: `${list.id}-add`,
			searchable: false,
			render: (setting) => {
				setting.setName("").addButton((button) => button.setButtonText("Add command").onClick(add));
				setting.settingEl.addClass("oqa-add-row");
			},
		};
		return [definition, addRow];
	}

	private commandRow(
		list: CommandList,
		command: ActionCommand,
		index: number,
	): SettingDefinitionRender {
		const info = describeCommand(this.app, command);
		return {
			name: info.name,
			id: `${list.id}-${index}`,
			render: (setting) => {
				const { group, short } = splitName(info.name);
				setting.settingEl.addClass("oqa-row");
				setting.setName(short).setDesc(group);
				setting.infoEl.find(".oqa-row-icon")?.remove();
				setIcon(setting.infoEl.createDiv({ cls: "oqa-row-icon" }), info.icon);
				list.decorate?.(setting, index);
				setting.addExtraButton((button) =>
					button
						.setIcon("lucide-pencil")
						.setTooltip("Edit command")
						.onClick(() =>
							new EditModal(this.app, "Edit command", command, ({ id, icon }) => {
								command.id = id;
								if (icon) command.icon = icon;
								else delete command.icon;
								void this.save();
							}).open(),
						),
				);
			},
		};
	}

	private addStar(setting: Setting, index: number): void {
		const { pullDown } = this.plugin.settings;
		const isPrimary = primaryIndex(pullDown) === index;
		setting.addExtraButton((button) => {
			button
				.setIcon("lucide-star")
				.setTooltip(isPrimary ? "Primary command" : "Make this the primary command")
				.onClick(() => {
					setPrimary(pullDown, index);
					void this.save();
				});
			button.extraSettingsEl.addClass("oqa-star");
			button.extraSettingsEl.toggleClass("is-primary", isPrimary);
			button.extraSettingsEl.setAttr("aria-pressed", String(isPrimary));
		});
	}

	private renderPreview(setting: Setting): void {
		const { pullDown } = this.plugin.settings;
		setting.setName("");
		setting.settingEl.addClass("oqa-preview");
		const tray = setting.controlEl.createDiv({ cls: "oqa-preview-tray" });
		const primary = primaryIndex(pullDown);
		pullDown.forEach((command, index) => {
			const info = describeCommand(this.app, command);
			const el = tray.createDiv({ cls: "oqa-preview-icon", attr: { "aria-label": info.name } });
			el.toggleClass("is-primary", index === primary);
			setIcon(el, info.icon);
		});
	}
}
