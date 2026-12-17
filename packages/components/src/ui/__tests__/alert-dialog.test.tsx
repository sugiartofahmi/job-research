import { cleanup, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogTitle,
} from "../alert-dialog.tsx";
import { press } from "./press.ts";

const TITLE = "Delete this note?";
const DESCRIPTION = "This cannot be undone";
const CONFIRM = "Delete";
const CANCEL = "Cancel";

type TDialogSpies = {
	onConfirm: () => void;
	onOpenChange: (open: boolean) => void;
};

const renderDialog = (): TDialogSpies => {
	const spies = { onConfirm: vi.fn(), onOpenChange: vi.fn() };
	render(
		(): JSX.Element => (
			<AlertDialog open onOpenChange={spies.onOpenChange}>
				<AlertDialogContent>
					<AlertDialogTitle>{TITLE}</AlertDialogTitle>
					<AlertDialogDescription>{DESCRIPTION}</AlertDialogDescription>
					<AlertDialogCancel>{CANCEL}</AlertDialogCancel>
					<AlertDialogAction onClick={spies.onConfirm}>
						{CONFIRM}
					</AlertDialogAction>
				</AlertDialogContent>
			</AlertDialog>
		),
	);
	return spies;
};

describe("AlertDialog", () => {
	afterEach(cleanup);

	it("is named by its title", (): void => {
		renderDialog();

		expect(screen.getByRole("alertdialog", { name: TITLE })).toBeTruthy();
	});

	it("runs the action and asks to close", (): void => {
		const spies = renderDialog();

		press(screen.getByRole("button", { name: CONFIRM }));

		expect(spies.onConfirm).toHaveBeenCalledOnce();
		expect(spies.onOpenChange).toHaveBeenCalledWith(false);
	});

	it("only asks to close on cancel", (): void => {
		const spies = renderDialog();

		press(screen.getByRole("button", { name: CANCEL }));

		expect(spies.onConfirm).not.toHaveBeenCalled();
		expect(spies.onOpenChange).toHaveBeenCalledWith(false);
	});

	it("ignores a press outside the dialog", async (): Promise<void> => {
		const spies = renderDialog();
		await new Promise((resolve): void => {
			setTimeout(resolve, 0);
		});

		press(document.body);

		expect(spies.onOpenChange).not.toHaveBeenCalled();
	});
});
