import { fireEvent, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SEARCH_DEBOUNCE_MS } from "#/libs/forms/search-debounce.ts";
import { SearchBox } from "#/routes/_authenticated/_components/search-box.tsx";

const LABEL = "Search users";
const APPLIED = "ada";
const TYPED = "grace";

const renderBox = (onChange: (next: string) => void): HTMLElement => {
	render(
		(): JSX.Element => (
			<SearchBox
				control={{ value: (): string => APPLIED, onChange }}
				label={LABEL}
				placeholder={LABEL}
			/>
		),
	);
	flush();
	return screen.getByRole("searchbox", { name: LABEL });
};

describe("SearchBox", () => {
	beforeEach((): void => {
		vi.useFakeTimers();
	});

	afterEach((): void => {
		vi.useRealTimers();
	});

	it("shows the search already in the URL", (): void => {
		expect(renderBox(vi.fn())).toHaveValue(APPLIED);
	});

	it("reports a typed search after the debounce, not on the keystroke itself", (): void => {
		const onChange = vi.fn();
		const input = renderBox(onChange);

		fireEvent.input(input, { target: { value: TYPED } });
		flush();
		expect(input).toHaveValue(TYPED);
		expect(onChange).not.toHaveBeenCalled();

		vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
		expect(onChange).toHaveBeenCalledExactlyOnceWith(TYPED);
	});
});
