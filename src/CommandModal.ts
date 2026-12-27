import { App, FuzzySuggestModal, type Command } from "obsidian";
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
