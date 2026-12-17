import { cleanup, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, it } from "vitest";
import { UI_MESSAGE } from "../../lib/messages.ts";
import {
	Field,
	fieldControlProps,
	fieldDescriptionId,
	fieldErrorId,
	fieldLabelId,
} from "../field.tsx";
import { Input } from "../input.tsx";

const FIELD_ID = "profile-name";
const LABEL = "Name";
const DESCRIPTION = "Shown to other members";
const INFO = "Your full name";
const ERROR = "Name is required";

const ATTRIBUTE = {
	DESCRIBED_BY: "aria-describedby",
	INVALID: "aria-invalid",
	LABELLED_BY: "aria-labelledby",
} as const;

type TFieldExtra = {
	description?: string;
	info?: string;
	errors?: readonly unknown[];
};

const renderField = (extra: () => TFieldExtra): void => {
	render(
		(): JSX.Element => (
			<Field
				id={FIELD_ID}
				label={LABEL}
				description={extra().description}
				info={extra().info}
				errors={extra().errors}
			>
				{(control): JSX.Element => <Input {...control} />}
			</Field>
		),
	);
};

describe("Field", () => {
	afterEach(cleanup);

	it("associates the label with the control", (): void => {
		renderField(() => ({}));

		const control = screen.getByLabelText(LABEL);
		expect(control.id).toBe(FIELD_ID);
		expect(control.getAttribute(ATTRIBUTE.INVALID)).toBe(String(false));
	});

	it("describes the control with its description", (): void => {
		renderField(() => ({ description: DESCRIPTION }));

		expect(screen.getByText(DESCRIPTION).id).toBe(fieldDescriptionId(FIELD_ID));
		expect(
			screen.getByLabelText(LABEL).getAttribute(ATTRIBUTE.DESCRIBED_BY),
		).toBe(fieldDescriptionId(FIELD_ID));
	});

	it("marks the same control invalid when an error arrives", (): void => {
		const [errors, setErrors] = createSignal<readonly unknown[]>([]);
		renderField(() => ({ description: DESCRIPTION, errors: errors() }));
		const control = screen.getByLabelText(LABEL);

		setErrors([{ message: ERROR }]);
		flush();

		expect(screen.getByLabelText(LABEL)).toBe(control);
		expect(control.getAttribute(ATTRIBUTE.INVALID)).toBe(String(true));
		expect(control.getAttribute(ATTRIBUTE.DESCRIBED_BY)).toBe(
			`${fieldDescriptionId(FIELD_ID)} ${fieldErrorId(FIELD_ID)}`,
		);
		expect(screen.getByRole("alert").id).toBe(fieldErrorId(FIELD_ID));
		expect(screen.getByRole("alert").textContent).toBe(ERROR);
	});

	it("shows an info button beside the label only when info is given", (): void => {
		const [info, setInfo] = createSignal<string | undefined>(undefined);
		renderField(() => ({ info: info() }));
		const name = UI_MESSAGE.MORE_INFO;
		expect(screen.queryByRole("button", { name })).toBeNull();

		setInfo(INFO);
		flush();

		expect(screen.getByRole("button", { name })).toBeTruthy();
	});
});

describe("fieldControlProps", () => {
	it("leaves aria-describedby out when there is nothing to describe", (): void => {
		expect(fieldControlProps(FIELD_ID, false, false)).toEqual({
			id: FIELD_ID,
			[ATTRIBUTE.LABELLED_BY]: fieldLabelId(FIELD_ID),
			[ATTRIBUTE.DESCRIBED_BY]: undefined,
			[ATTRIBUTE.INVALID]: String(false),
		});
	});
});
