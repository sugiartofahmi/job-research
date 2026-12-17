import { cleanup, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { type Component, createSignal, flush, Show } from "solid-js";
import { afterEach, describe, expect, it } from "vitest";
import { useFocusOnMount } from "#/libs/forms/use-focus-on-mount.ts";

const FIRST = "First";
const TITLE = "Title";

const TitleInput: Component = (): JSX.Element => {
	const focusOnMount = useFocusOnMount();

	return <input aria-label={TITLE} ref={focusOnMount} />;
};

describe("useFocusOnMount", () => {
	afterEach(cleanup);

	it("takes the focus when it appears after the first page load", (): void => {
		const [open, setOpen] = createSignal(false);
		render(
			(): JSX.Element => (
				<>
					<input aria-label={FIRST} />
					<Show when={open()}>
						<TitleInput />
					</Show>
				</>
			),
		);
		screen.getByLabelText(FIRST).focus();

		setOpen(true);
		flush();

		expect(document.activeElement).toBe(screen.getByLabelText(TITLE));
	});
});
