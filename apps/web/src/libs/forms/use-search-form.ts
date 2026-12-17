import { createForm, type TFormOptions } from "@app/solid/form";
import type { Accessor } from "solid-js";
import { formSubmitHandler, type TFormHook } from "#/libs/forms/form-hook.ts";
import { SEARCH_DEBOUNCE_MS } from "#/libs/forms/search-debounce.ts";

export type TSearchValues = {
	search?: string | undefined;
};

export type TSearchControl = {
	value: Accessor<string>;
	onChange: (next: string) => void;
};

type TSearchSchema = NonNullable<
	TFormOptions<TSearchValues>["validators"]
>["onChange"];

export const useSearchForm = (
	schema: TSearchSchema,
	control: TSearchControl,
): TFormHook<TSearchValues> => {
	const form = createForm<TSearchValues>(() => ({
		defaultValues: { search: control.value() },
		validators: { onChange: schema },
		listeners: {
			onChange: ({ formApi }): void =>
				control.onChange(formApi.state.values.search ?? ""),
			onChangeDebounceMs: SEARCH_DEBOUNCE_MS,
		},
		onSubmit: ({ value }): void => control.onChange(value.search ?? ""),
	}));

	return { form, onSubmit: formSubmitHandler(form) };
};
