import { App, Modal, SearchComponent, Setting, getIconIds, setIcon } from "obsidian";
import { CommandModal } from "./CommandModal";
import { describeCommand } from "./commands";
import type { ActionCommand } from "./settings";

const BATCH = 120;
const SCROLL_AHEAD = 200;

function iconLabel(icon: string): string {
	return icon.replace(/^lucide-/, "").replace(/-/g, " ");
}

export class EditModal extends Modal {
	private id: string;
	private icon: string | undefined;
	private commandRow!: Setting;
	private gridEl!: HTMLElement;
	private query = "";
	private matches: string[] = [];
	private shown = 0;

	constructor(
		app: App,
		title: string,
		command: ActionCommand,
		private save: (command: ActionCommand) => void,
	) {
		super(app);
		this.id = command.id;
		this.icon = command.icon;
		this.setTitle(title);
		this.modalEl.addClass("oqa-edit");
	}

	onOpen(): void {
		this.commandRow = new Setting(this.contentEl).addButton((button) =>
			button.setButtonText("Change").onClick(() =>
				new CommandModal(this.app, (id) => {
					this.id = id;
					this.renderCommand();
					this.renderIcons();
				}).open(),
			),
		);
		this.commandRow.settingEl.addClass("oqa-edit-command");
		new SearchComponent(this.contentEl.createDiv({ cls: "oqa-edit-search" }))
			.setPlaceholder("Search icons")
			.onChange((query) => {
				this.query = query.trim().toLowerCase();
				this.renderIcons();
			});
		this.gridEl = this.contentEl.createDiv({ cls: "oqa-icons" });
		this.gridEl.addEventListener("scroll", () => {
			const { scrollTop, clientHeight, scrollHeight } = this.gridEl;
			if (scrollTop + clientHeight > scrollHeight - SCROLL_AHEAD) this.renderBatch();
		});
		new Setting(this.contentEl)
			.setClass("oqa-edit-buttons")
			.addButton((button) => button.setButtonText("Cancel").onClick(() => this.close()))
			.addButton((button) =>
				button
					.setButtonText("Save")
					.setCta()
					.onClick(() => {
						this.save(this.icon ? { id: this.id, icon: this.icon } : { id: this.id });
						this.close();
					}),
			);
		this.renderCommand();
		this.renderIcons();
	}

	onClose(): void {
		this.contentEl.empty();
	}

	private renderCommand(): void {
		const info = describeCommand(this.app, { id: this.id, icon: this.icon });
		this.commandRow.nameEl.empty();
		setIcon(this.commandRow.nameEl.createSpan({ cls: "oqa-row-icon" }), info.icon);
		this.commandRow.nameEl.createSpan({ text: info.name });
	}

	private renderIcons(): void {
		const words = this.query.split(/\s+/).filter(Boolean);
		const wanted = getIconIds().filter((icon) => {
			const label = iconLabel(icon).toLowerCase();
			return words.every((word) => label.includes(word));
		});
		this.gridEl.empty();
		this.gridEl.scrollTop = 0;
		this.shown = 0;
		if (!words.length) {
			this.addIcon(undefined);
			if (this.icon) wanted.unshift(this.icon);
		}
		this.matches = [...new Set(wanted)];
		if (!this.matches.length) this.gridEl.createDiv({ cls: "oqa-no-icons", text: "No icons found" });
		this.renderBatch();
	}

	private renderBatch(): void {
		const next = this.matches.slice(this.shown, this.shown + BATCH);
		this.shown += next.length;
		for (const icon of next) this.addIcon(icon);
	}

	private addIcon(icon: string | undefined): void {
		const label = icon ? iconLabel(icon) : "The command's own icon";
		const el = this.gridEl.createEl("button", {
			cls: "oqa-icon-choice clickable-icon",
			attr: { type: "button", "aria-label": label },
		});
		setIcon(el, icon ?? describeCommand(this.app, { id: this.id }).icon);
		el.toggleClass("is-chosen", icon === this.icon);
		el.addEventListener("click", () => {
			this.icon = icon;
			for (const other of this.gridEl.findAll(".is-chosen")) other.removeClass("is-chosen");
			el.addClass("is-chosen");
			this.renderCommand();
		});
	}
}
