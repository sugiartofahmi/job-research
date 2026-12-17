import { renderHook } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { confirmClear } from "#/libs/confirm/confirm-store.ts";
import {
	type TConfirmedForm,
	useConfirmedForm,
} from "#/routes/_authenticated/_hooks/use-confirmed-form.ts";

const schema = z.object({ title: z.string().min(1) });

type TValues = z.input<typeof schema>;

const DEFAULT_VALUES: TValues = { title: "" };
const TITLE = "A note";

const submitTitle = async (
	confirmed: TConfirmedForm<TValues>,
	title: string,
): Promise<void> => {
	confirmed.form.setFieldValue("title", title);
	await confirmed.form.handleSubmit();
};

describe("useConfirmedForm", () => {
	afterEach(confirmClear);

	it("asks for confirmation on submit and runs the action only once confirmed", async (): Promise<void> => {
		const run = vi.fn();
		const { result } = renderHook(() =>
			useConfirmedForm<TValues>({ defaultValues: DEFAULT_VALUES, schema, run }),
		);

		await submitTitle(result, TITLE);
		await vi.waitFor((): void => {
			expect(result.confirm.open()).toBe(true);
		});
		expect(run).not.toHaveBeenCalled();

		result.confirm.onConfirm();

		expect(run).toHaveBeenCalledTimes(1);
		expect(run.mock.calls[0]?.[0]).toEqual({ title: TITLE });
		await vi.waitFor((): void => {
			expect(result.confirm.open()).toBe(false);
		});
	});

	it("hands the form to the action so it can reset after success", async (): Promise<void> => {
		const { result } = renderHook(() =>
			useConfirmedForm<TValues>({
				defaultValues: DEFAULT_VALUES,
				schema,
				run: (_value, form): void => form.reset(),
			}),
		);

		await submitTitle(result, TITLE);
		expect(result.form.state.values.title).toBe(TITLE);
		result.confirm.onConfirm();

		expect(result.form.state.values.title).toBe("");
	});

	it("does not ask for confirmation while the values are invalid", async (): Promise<void> => {
		const run = vi.fn();
		const { result } = renderHook(() =>
			useConfirmedForm<TValues>({ defaultValues: DEFAULT_VALUES, schema, run }),
		);

		await submitTitle(result, "");

		expect(result.confirm.open()).toBe(false);
		expect(run).not.toHaveBeenCalled();
	});
});
