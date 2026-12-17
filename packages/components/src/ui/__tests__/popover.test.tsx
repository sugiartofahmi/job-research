import { cleanup, fireEvent, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Popover, PopoverContent, PopoverTrigger } from "../popover.tsx";
import { press } from "./press.ts";

const TRIGGER = "Filters";
const FIRST = "Role";
const PLAIN = "No fields here";
const OUTSIDE = "Search";

const WithFields: Component = (): JSX.Element => (
	<>
		<input aria-label={OUTSIDE} />
		<Popover>
			<PopoverTrigger>{TRIGGER}</PopoverTrigger>
			<PopoverContent>
				<button type="button" disabled>
					Off
				</button>
				<input aria-label={FIRST} />
			</PopoverContent>
		</Popover>
	</>
);

const WithText: Component = (): JSX.Element => (
	<Popover>
		<PopoverTrigger>{TRIGGER}</PopoverTrigger>
		<PopoverContent>{PLAIN}</PopoverContent>
	</Popover>
);

const trigger = (): HTMLElement =>
	screen.getByRole("button", { name: TRIGGER });

const opened = async (): Promise<HTMLElement> => {
	press(trigger());
	return screen.findByRole("dialog");
};

const focusReaches = (element: () => HTMLElement): Promise<void> =>
	vi.waitFor((): void => {
		expect(document.activeElement).toBe(element());
	});

const closed = (): Promise<void> =>
	vi.waitFor((): void => {
		expect(screen.queryByRole("dialog")).toBeNull();
	});

describe("Popover and focus", () => {
	afterEach(cleanup);

	it("moves the focus to the first control that can take it", async (): Promise<void> => {
		render((): JSX.Element => <WithFields />);
		await opened();

		await focusReaches(() => screen.getByRole("textbox", { name: FIRST }));
	});

	it("focuses the panel itself when it has no control", async (): Promise<void> => {
		render((): JSX.Element => <WithText />);
		const panel = await opened();

		await focusReaches(() => panel);
	});

	it("gives the focus back to the trigger on Escape", async (): Promise<void> => {
		render((): JSX.Element => <WithFields />);
		const panel = await opened();
		await focusReaches(() => screen.getByRole("textbox", { name: FIRST }));

		fireEvent.keyDown(panel, { key: "Escape" });

		await closed();
		await focusReaches(trigger);
	});

	it("leaves the focus where the user moved it", async (): Promise<void> => {
		render((): JSX.Element => <WithFields />);
		await opened();
		await focusReaches(() => screen.getByRole("textbox", { name: FIRST }));
		const outside = screen.getByLabelText(OUTSIDE);

		outside.focus();
		fireEvent.keyDown(outside, { key: "Escape" });

		await closed();
		await focusReaches(() => outside);
	});
});
