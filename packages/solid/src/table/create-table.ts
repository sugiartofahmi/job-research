import {
	constructTable,
	type RowData,
	type Table,
	type TableFeatures,
	type TableOptions,
} from "@tanstack/table-core";
import { getOwner, merge, onCleanup, untrack } from "solid-js";
import { solidReactivity } from "./solid-reactivity.ts";

const mergeLive = <TOptions extends object>(
	base: TOptions,
	next: object,
): TOptions => merge(base, next) as unknown as TOptions;

export const createTable = <
	TFeatures extends TableFeatures,
	TData extends RowData,
>(
	options: TableOptions<TFeatures, TData>,
): Table<TFeatures, TData> => {
	const reactivity = solidReactivity(getOwner());
	const table = untrack(
		(): Table<TFeatures, TData> =>
			constructTable(
				mergeLive(options, {
					features: { coreReactivityFeature: reactivity, ...options.features },
					mergeOptions: mergeLive,
				}),
			),
	);

	untrack((): void =>
		table.setOptions((previous) => mergeLive(previous, options)),
	);
	onCleanup((): void => reactivity.unmount?.());

	return table;
};
