import { cleanup, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { createSignal } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button } from "../button.tsx";
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "../dropdown-menu.tsx";
import { press } from "./press.ts";

const TRIGGER = "Row actions";
const ITEM = { EDIT: "Edit", DELETE: "Delete", TITLE: "Title" } as const;

type TMenuSpies = { onEdit: () => void; onDelete: () => void };

const renderMenu = (): TMenuSpies => {
	const spies = { onEdit: vi.fn(), onDelete: vi.fn() };
	const [visible, setVisible] = createSignal(true);
	render(
		(): JSX.Element => (
			<DropdownMenu modal={false}>
				<DropdownMenuTrigger as={Button} variant="ghost" size="icon-sm">
					{TRIGGER}
				</DropdownMenuTrigger>
				<DropdownMenuContent>
					<DropdownMenuItem onSelect={spies.onEdit}>
						{ITEM.EDIT}
					</DropdownMenuItem>
					<DropdownMenuItem
						variant="destructive"
						disabled
						onSelect={spies.onDelete}
					>
						{ITEM.DELETE}
					</DropdownMenuItem>
					<DropdownMenuCheckboxItem checked={visible()} onChange={setVisible}>
						{ITEM.TITLE}
					</DropdownMenuCheckboxItem>
				</DropdownMenuContent>
			</DropdownMenu>
		),
	);
	press(screen.getByRole("button", { name: TRIGGER }));
	return spies;
};

describe("DropdownMenu", () => {
	afterEach(cleanup);

	it("opens from a trigger that looks like a button", (): void => {
		renderMenu();

		const trigger = screen.getByRole("button", { name: TRIGGER });
		expect(trigger.dataset.variant).toBe("ghost");
		expect(trigger.getAttribute("aria-expanded")).toBe(String(true));
		expect(screen.getByRole("menu")).toBeTruthy();
	});

	it("runs the chosen item once", (): void => {
		const spies = renderMenu();

		press(screen.getByRole("menuitem", { name: ITEM.EDIT }));

		expect(spies.onEdit).toHaveBeenCalledOnce();
	});

	it("does not run a disabled item", (): void => {
		const spies = renderMenu();

		press(screen.getByRole("menuitem", { name: ITEM.DELETE }));

		expect(spies.onDelete).not.toHaveBeenCalled();
	});

	it("keeps the menu open while columns are toggled", (): void => {
		renderMenu();
		const item = screen.getByRole("menuitemcheckbox", { name: ITEM.TITLE });

		press(item);

		expect(item.getAttribute("aria-checked")).toBe(String(false));
		expect(screen.getByRole("menu")).toBeTruthy();
	});
});
