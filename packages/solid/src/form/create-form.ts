import type { JSX } from "@solidjs/web";
import { type DeepKeys, FormApi } from "@tanstack/form-core";
import { useSelector } from "@tanstack/solid-store";
import {
	type Accessor,
	createEffect,
	createUniqueId,
	omit,
	onSettled,
	untrack,
} from "solid-js";
import { createField } from "./create-field.ts";
import type {
	TFieldApiOptions,
	TFieldProps,
	TFormApi,
	TFormOptions,
	TFormState,
	TSolidForm,
	TSubscribeProps,
} from "./form-types.ts";

export const createForm = <TValues>(
	options: Accessor<TFormOptions<TValues>>,
): TSolidForm<TValues> => {
	const formId = createUniqueId();
	const resolved = (): TFormOptions<TValues> => ({ formId, ...options() });
	const api: TFormApi<TValues> = new FormApi(untrack(resolved));

	onSettled(() => api.mount());
	createEffect(resolved, (next): void => api.update(next), { defer: true });

	const select = <TSelected>(
		selector: (state: TFormState<TValues>) => TSelected,
	): Accessor<TSelected> => useSelector(api.store, selector);

	return Object.assign(api, {
		Field: <TName extends DeepKeys<TValues>>(
			props: TFieldProps<TValues, TName>,
		): JSX.Element => {
			const field = createField<TValues, TName>(
				() =>
					({ ...omit(props, "children"), form: api }) as TFieldApiOptions<
						TValues,
						TName
					>,
			);
			return props.children(field);
		},
		Subscribe: <TSelected>(
			props: TSubscribeProps<TValues, TSelected>,
		): JSX.Element => props.children(select((state) => props.selector(state))),
		useSelector: select,
	});
};
