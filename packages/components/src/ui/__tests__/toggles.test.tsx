import { cleanup, fireEvent, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Checkbox } from "../checkbox.tsx";
import { Label } from "../label.tsx";
import { Switch } from "../switch.tsx";

const LABEL = "Read notes";
const CONTROL_ID = "note-read";

const TOGGLES = [
	{ name: "Checkbox", role: "checkbox", Toggle: Checkbox },
	{ name: "Switch", role: "switch", Toggle: Switch },
] as const;

describe.each(TOGGLES)("$name", ({ role, Toggle }) => {
	afterEach(cleanup);

	it("toggles from its label", (): void => {
		const [checked, setChecked] = createSignal(false);
		render(
			(): JSX.Element => (
				<>
					<Toggle id={CONTROL_ID} checked={checked()} onChange={setChecked} />
					<Label for={CONTROL_ID}>{LABEL}</Label>
				</>
			),
		);
		const control = screen.getByRole<HTMLInputElement>(role, { name: LABEL });

		fireEvent.click(screen.getByText(LABEL));
		flush();

		expect(checked()).toBe(true);
		expect(control.checked).toBe(true);
	});

	it("stays on the value it is given", (): void => {
		const onChange = vi.fn();
		render(
			(): JSX.Element => (
				<Toggle aria-label={LABEL} checked={false} onChange={onChange} />
			),
		);
		const control = screen.getByRole<HTMLInputElement>(role, { name: LABEL });

		fireEvent.click(control);
		flush();

		expect(onChange).toHaveBeenCalledWith(true);
		expect(control.checked).toBe(false);
	});

	it("does not toggle while disabled", (): void => {
		const onChange = vi.fn();
		render(
			(): JSX.Element => (
				<Toggle aria-label={LABEL} disabled onChange={onChange} />
			),
		);
		const control = screen.getByRole<HTMLInputElement>(role, { name: LABEL });

		fireEvent.click(control);
		flush();

		expect(control.disabled).toBe(true);
		expect(onChange).not.toHaveBeenCalled();
	});
});
