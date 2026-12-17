import { cleanup, fireEvent, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { type Component, createSignal } from "solid-js";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogTitle,
} from "../alert-dialog.tsx";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "../dropdown-menu.tsx";
import { press } from "./press.ts";

const TRIGGER = "Row actions";
const ASK = "Delete";
const TITLE = "Delete this row?";
const CANCEL = "Cancel";

const MenuWithDialog: Component = (): JSX.Element => {
	const [open, setOpen] = createSignal(false);

	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger>{TRIGGER}</DropdownMenuTrigger>
				<DropdownMenuContent>
					<DropdownMenuItem onSelect={() => setOpen(true)}>
						{ASK}
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
			<AlertDialog open={open()} onOpenChange={setOpen}>
				<AlertDialogContent>
					<AlertDialogTitle>{TITLE}</AlertDialogTitle>
					<AlertDialogCancel>{CANCEL}</AlertDialogCancel>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
};

const menuOpen = async (): Promise<HTMLElement> => {
	const trigger = screen.getByRole("button", { name: TRIGGER });
	trigger.focus();
	press(trigger);
	await screen.findByRole("menu");
	return trigger;
};

const PAINT_MARGIN_MS = 100;

const focusSettled = (): Promise<void> =>
	new Promise((resolve) => setTimeout(resolve, PAINT_MARGIN_MS));

describe("DropdownMenu and focus", () => {
	beforeAll((): void => {
		Element.prototype.scrollIntoView = vi.fn();
	});

	afterEach(cleanup);

	it("leaves the focus in a dialog that one of its items opened", async (): Promise<void> => {
		render((): JSX.Element => <MenuWithDialog />);
		await menuOpen();

		press(screen.getByRole("menuitem", { name: ASK }));

		const dialog = await screen.findByRole("alertdialog");
		await vi.waitFor((): void => {
			expect(screen.queryByRole("menu")).toBeNull();
		});
		await focusSettled();
		expect(dialog.contains(document.activeElement)).toBe(true);
	});

	it("gives the focus back to its trigger when nothing else took it", async (): Promise<void> => {
		render((): JSX.Element => <MenuWithDialog />);
		const trigger = await menuOpen();

		fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });

		await vi.waitFor((): void => {
			expect(document.activeElement).toBe(trigger);
		});
	});
});
