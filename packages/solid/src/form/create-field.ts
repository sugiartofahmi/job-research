import { type DeepKeys, FieldApi } from "@tanstack/form-core";
import { useSelector } from "@tanstack/solid-store";
import { type Accessor, createEffect, onSettled, untrack } from "solid-js";
import type { TFieldApi, TFieldApiOptions } from "./form-types.ts";

export const createField = <TValues, TName extends DeepKeys<TValues>>(
	options: Accessor<TFieldApiOptions<TValues, TName>>,
): Accessor<TFieldApi<TValues, TName>> => {
	const api: TFieldApi<TValues, TName> = new FieldApi(untrack(options));
	const state = useSelector(api.store);

	onSettled(() => api.mount());
	createEffect(options, (next): void => api.update(next), { defer: true });

	return (): TFieldApi<TValues, TName> => {
		state();
		return api;
	};
};
