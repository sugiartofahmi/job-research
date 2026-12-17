import { A } from "@mobily/ts-belt";
import { type Accessor, createSignal, untrack } from "solid-js";

export type TFilterPanelOptions<TValues extends object> = {
	applied: Accessor<TValues>;
	empty: TValues;
	normalize: (values: TValues) => TValues;
	count: (values: TValues) => number;
	commit: (values: TValues) => void;
};

export type TFilterPanel<TValues extends object> = {
	draft: Accessor<TValues>;
	activeCount: Accessor<number>;
	open: Accessor<boolean>;
	onOpenChange: (open: boolean) => void;
	onDraftChange: (patch: Partial<TValues>) => void;
	onApply: () => void;
	onReset: () => void;
	onClear: () => void;
};

type TPanelState<TValues extends object> = {
	draft: TValues;
	open: boolean;
};

export const blankToUndefined = (
	value: string | undefined,
): string | undefined => (value === "" ? undefined : value);

export const definedCount = (values: readonly unknown[]): number =>
	A.length(A.filter(values, (value) => value !== undefined));

export const useFilterPanel = <TValues extends object>(
	options: TFilterPanelOptions<TValues>,
): TFilterPanel<TValues> => {
	const [state, setState] = createSignal<TPanelState<TValues>>({
		draft: untrack(options.applied),
		open: false,
	});
	const patchState = (patch: Partial<TPanelState<TValues>>): void => {
		setState((current) => ({ ...current, ...patch }));
	};

	return {
		draft: (): TValues => state().draft,
		activeCount: (): number => options.count(options.applied()),
		open: (): boolean => state().open,
		onOpenChange: (next: boolean): void =>
			patchState({ draft: options.applied(), open: next }),
		onDraftChange: (patch: Partial<TValues>): void => {
			setState((current) => ({
				...current,
				draft: { ...current.draft, ...patch },
			}));
		},
		onApply: (): void => {
			options.commit(options.normalize(state().draft));
			patchState({ open: false });
		},
		onReset: (): void => patchState({ draft: options.empty }),
		onClear: (): void => options.commit(options.empty),
	};
};
