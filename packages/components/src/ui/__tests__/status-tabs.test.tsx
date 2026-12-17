import { cleanup, fireEvent, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StatusTabs, type TStatusTab } from "../status-tabs.tsx";

const STATUS = {
	ACTIVE: "active",
	BANNED: "banned",
	ALL: "all",
} as const;

type TStatus = (typeof STATUS)[keyof typeof STATUS];

const LIST_LABEL = "User status";
const SELECTED = "aria-selected";

const TABS: readonly TStatusTab<TStatus>[] = [
	{ value: STATUS.ACTIVE, label: "Active", count: 12 },
	{ value: STATUS.BANNED, label: "Banned", count: 3 },
	{ value: STATUS.ALL, label: "All" },
];

const renderTabs = (
	value: TStatus,
	onChange: (value: TStatus) => void = vi.fn(),
): void => {
	render(
		(): JSX.Element => (
			<StatusTabs
				tabs={TABS}
				value={value}
				label={LIST_LABEL}
				onChange={onChange}
			/>
		),
	);
	flush();
};

describe("StatusTabs", () => {
	afterEach(cleanup);

	it("renders a tab per status with its count", (): void => {
		renderTabs(STATUS.ACTIVE);

		expect(screen.getByRole("tablist", { name: LIST_LABEL })).toBeTruthy();
		expect(screen.getByRole("tab", { name: "Active 12" })).toBeTruthy();
		expect(screen.getByRole("tab", { name: "Banned 3" })).toBeTruthy();
		expect(screen.getByRole("tab", { name: "All" })).toBeTruthy();
	});

	it("marks the controlled value without reporting a change", (): void => {
		const onChange = vi.fn();
		renderTabs(STATUS.BANNED, onChange);

		expect(
			screen.getByRole("tab", { name: "Banned 3" }).getAttribute(SELECTED),
		).toBe(String(true));
		expect(onChange).not.toHaveBeenCalled();
	});

	it("reports the chosen status without switching on its own", (): void => {
		const onChange = vi.fn();
		renderTabs(STATUS.ACTIVE, onChange);

		const banned = screen.getByRole("tab", { name: "Banned 3" });
		fireEvent.pointerDown(banned, { button: 0, pointerType: "mouse" });
		fireEvent.pointerUp(banned, { button: 0, pointerType: "mouse" });
		fireEvent.click(banned);
		flush();

		expect(onChange).toHaveBeenCalledWith(STATUS.BANNED);
		expect(
			screen.getByRole("tab", { name: "Active 12" }).getAttribute(SELECTED),
		).toBe(String(true));
	});
});
