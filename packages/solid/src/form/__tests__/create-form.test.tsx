import { cleanup, fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, flush, Show } from "solid-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createForm, type TSolidForm } from "../index.ts";
import {
	EMPTY,
	errorOf,
	ISSUE,
	schema,
	TextField,
	type TValues,
	type,
} from "./note-form.tsx";

const warned = vi.fn();

beforeEach(() => {
	warned.mockClear();
	vi.spyOn(console, "warn").mockImplementation(warned);
	vi.spyOn(console, "error").mockImplementation(warned);
});

afterEach(() => {
	cleanup();
	vi.useRealTimers();
	expect(warned.mock.calls).toEqual([]);
	vi.restoreAllMocks();
});

describe("createForm", () => {
	it("validates a field on blur and clears the error when it is fixed", async () => {
		render(() => {
			const form = createForm(() => ({
				defaultValues: EMPTY,
				validators: { onBlur: schema },
			}));
			return <TextField form={form} name="title" />;
		});

		expect(errorOf("title")).toBe("");
		fireEvent.blur(screen.getByLabelText("title"));
		await vi.waitFor(() => expect(errorOf("title")).toBe(ISSUE.TITLE));

		type("title", "A note");
		fireEvent.blur(screen.getByLabelText("title"));
		await vi.waitFor(() => expect(errorOf("title")).toBe(""));
	});

	it("blocks an invalid submit, then submits the typed values", async () => {
		const submitted = vi.fn();
		let form!: TSolidForm<TValues>;
		render(() => {
			form = createForm(() => ({
				defaultValues: EMPTY,
				validators: { onSubmit: schema },
				onSubmit: ({ value }): void => submitted(value),
			}));
			return (
				<>
					<TextField form={form} name="title" />
					<TextField form={form} name="body" />
				</>
			);
		});

		await form.handleSubmit();
		flush();
		expect(submitted).not.toHaveBeenCalled();
		expect(errorOf("title")).toBe(ISSUE.TITLE);
		expect(errorOf("body")).toBe(ISSUE.BODY);

		type("title", "A note");
		type("body", "Long enough");
		await form.handleSubmit();
		expect(submitted).toHaveBeenCalledWith({
			title: "A note",
			body: "Long enough",
		});
	});

	it("exposes the submitting state through Subscribe", async () => {
		let finish!: () => void;
		let form!: TSolidForm<TValues>;
		render(() => {
			form = createForm(() => ({
				defaultValues: { title: "A", body: "Body" },
				onSubmit: (): Promise<void> =>
					new Promise((resolve) => {
						finish = resolve;
					}),
			}));
			return (
				<form.Subscribe selector={(state) => state.isSubmitting}>
					{(submitting) => (
						<button type="submit" disabled={submitting()}>
							Save
						</button>
					)}
				</form.Subscribe>
			);
		});

		const button = screen.getByRole<HTMLButtonElement>("button");
		expect(button.disabled).toBe(false);
		const done = form.handleSubmit();
		await vi.waitFor(() => expect(button.disabled).toBe(true));
		finish();
		await done;
		await vi.waitFor(() => expect(button.disabled).toBe(false));
	});

	it("shows values that are set or reset from code", () => {
		let form!: TSolidForm<TValues>;
		render(() => {
			form = createForm(() => ({ defaultValues: EMPTY }));
			return <TextField form={form} name="title" />;
		});

		const input = screen.getByLabelText<HTMLInputElement>("title");
		form.setFieldValue("title", "From code");
		flush();
		expect(input.value).toBe("From code");
		form.reset();
		flush();
		expect(input.value).toBe("");
	});

	it("runs a debounced change listener once", async () => {
		vi.useFakeTimers();
		const changed = vi.fn();
		render(() => {
			const form = createForm(() => ({
				defaultValues: EMPTY,
				listeners: {
					onChange: ({ formApi }): void => changed(formApi.state.values.title),
					onChangeDebounceMs: 200,
				},
			}));
			return <TextField form={form} name="title" />;
		});

		type("title", "a");
		type("title", "ab");
		await vi.advanceTimersByTimeAsync(250);
		expect(changed.mock.calls).toEqual([["ab"]]);
	});

	it("uses the latest options and follows new default values", async () => {
		const submitted = vi.fn();
		const [title, setTitle] = createSignal("First");
		let form!: TSolidForm<TValues>;
		render(() => {
			form = createForm(() => {
				const current = title();
				return {
					defaultValues: { title: current, body: "Body" },
					onSubmit: (): void => submitted(current),
				};
			});
			return <TextField form={form} name="title" />;
		});

		setTitle("Second");
		flush();
		expect(screen.getByLabelText<HTMLInputElement>("title").value).toBe(
			"Second",
		);
		await form.handleSubmit();
		expect(submitted).toHaveBeenCalledWith("Second");
	});

	it("mounts a field that appears later", async () => {
		const [open, setOpen] = createSignal(false);
		render(() => {
			const form = createForm(() => ({
				defaultValues: EMPTY,
				validators: { onBlur: schema },
			}));
			return (
				<Show when={open()}>
					<TextField form={form} name="body" />
				</Show>
			);
		});

		setOpen(true);
		flush();
		fireEvent.blur(screen.getByLabelText("body"));
		await vi.waitFor(() => expect(errorOf("body")).toBe(ISSUE.BODY));
	});
});
