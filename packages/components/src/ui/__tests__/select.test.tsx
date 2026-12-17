import { cleanup, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Field } from "../field.tsx";
import {
	Select,
	SelectContent,
	SelectTrigger,
	type TSelectOption,
} from "../select.tsx";
import { press } from "./press.ts";

const LABEL = "Role";
const ROLE = { ADMIN: "admin", MEMBER: "member" } as const;
const PLACEHOLDER = "Pick a role";

const OPTIONS: readonly TSelectOption[] = [
	{ value: ROLE.ADMIN, label: "Administrator" },
	{ value: ROLE.MEMBER, label: "Member" },
];

type TSelectSetup = {
	options?: () => readonly TSelectOption[];
	value?: string;
};

const renderSelect = (setup: TSelectSetup = {}): ReturnType<typeof vi.fn> => {
	const onChange = vi.fn();
	const options = setup.options ?? ((): readonly TSelectOption[] => OPTIONS);
	render(
		(): JSX.Element => (
			<Field id="role" label={LABEL}>
				{(control): JSX.Element => (
					<Select
						options={options()}
						value={setup.value ?? ROLE.ADMIN}
						onChange={onChange}
						placeholder={PLACEHOLDER}
					>
						<SelectTrigger {...control} />
						<SelectContent />
					</Select>
				)}
			</Field>
		),
	);
	flush();
	return onChange;
};

const trigger = (): HTMLElement =>
	screen.getByRole("combobox", { name: new RegExp(LABEL) });

describe("Select", () => {
	afterEach(cleanup);

	it("is a combobox named by the field and shows the chosen label", (): void => {
		renderSelect();

		expect(trigger().textContent).toBe("Administrator");
		expect(screen.getByLabelText(LABEL)).toBe(trigger());
	});

	it("shows the placeholder when nothing is chosen", (): void => {
		renderSelect({ value: "" });

		expect(trigger().textContent).toBe(PLACEHOLDER);
	});

	it("reports the option that is picked", (): void => {
		const onChange = renderSelect();

		press(trigger());
		press(screen.getByRole("option", { name: "Member" }));

		expect(onChange).toHaveBeenCalledExactlyOnceWith(ROLE.MEMBER);
	});

	it("keeps the value when the chosen option is picked again", (): void => {
		const onChange = renderSelect();

		press(trigger());
		press(screen.getByRole("option", { name: "Administrator" }));

		expect(onChange).not.toHaveBeenCalled();
		expect(trigger().textContent).toBe("Administrator");
	});

	it("shows the label once late options arrive, and reports no change", (): void => {
		const [options, setOptions] = createSignal<readonly TSelectOption[]>([]);
		const onChange = renderSelect({ options });

		setOptions(OPTIONS);
		flush();

		expect(trigger().textContent).toBe("Administrator");
		expect(onChange).not.toHaveBeenCalled();
	});
});
