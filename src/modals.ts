import { App, FuzzySuggestModal, getIconIds, setIcon, type Command, type FuzzyMatch } from "obsidian";
import { internals } from "./internals";

export class CommandModal extends FuzzySuggestModal<Command> {
	constructor(
		app: App,
		private choose: (id: string) => void,
	) {
		super(app);
		this.setPlaceholder("Pick a command");
	}

	getItems(): Command[] {
		return Object.values(internals(this.app).commands.commands);
	}

	getItemText(command: Command): string {
		return command.name;
	}

	onChooseItem(command: Command): void {
		this.choose(command.id);
	}
}

export class IconModal extends FuzzySuggestModal<string> {
	constructor(
		app: App,
		private choose: (icon: string | undefined) => void,
	) {
		super(app);
		this.setPlaceholder("Search icons");
	}

	getItems(): string[] {
		return ["", ...getIconIds()];
	}

	getItemText(icon: string): string {
		return icon ? icon.replace(/^lucide-/, "").replace(/-/g, " ") : "Use the command's own icon";
	}

	renderSuggestion(match: FuzzyMatch<string>, el: HTMLElement): void {
		el.addClass("pdp-icon-option");
		setIcon(el.createSpan(), match.item || "lucide-rotate-ccw");
		super.renderSuggestion(match, el.createSpan());
	}

	onChooseItem(icon: string): void {
		this.choose(icon || undefined);
	}
}
