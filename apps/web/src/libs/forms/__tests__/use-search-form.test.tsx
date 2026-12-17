import { renderHook } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import type { TFormHook } from "#/libs/forms/form-hook.ts";
import {
	type TSearchControl,
	type TSearchValues,
	useSearchForm,
} from "#/libs/forms/use-search-form.ts";

const schema = z.object({ search: z.string().optional() });

const QUERY = "hello";

const renderSearch = (control: TSearchControl): TFormHook<TSearchValues> => {
	const { result } = renderHook(() => useSearchForm(schema, control));
	flush();
	return result;
};

describe("useSearchForm", () => {
	it("starts from the search already in the URL", (): void => {
		const { form } = renderSearch({
			value: (): string => QUERY,
			onChange: (): void => undefined,
		});

		expect(form.state.values.search).toBe(QUERY);
	});

	it("follows the URL until somebody types", (): void => {
		const [value, setValue] = createSignal(QUERY);
		const { form } = renderSearch({
			value,
			onChange: (): void => undefined,
		});

		setValue("");
		flush();

		expect(form.state.values.search).toBe("");
	});

	it("reports an empty string, not undefined, when the search is cleared", async (): Promise<void> => {
		const onChange = vi.fn();
		const { form } = renderSearch({ value: (): string => QUERY, onChange });

		form.setFieldValue("search", undefined);
		await form.handleSubmit();

		expect(onChange).toHaveBeenLastCalledWith("");
	});
});
