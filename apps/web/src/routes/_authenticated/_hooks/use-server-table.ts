import { SORT_DIRECTION, type TSortDirection } from "@app/schemas";
import {
	type ColumnVisibilityState,
	createTable,
	type PaginationState,
	type RowData,
	type SortingState,
	type Table,
	type TableOptions,
	type TableState,
	type Updater,
} from "@app/solid/table";
import { A, O } from "@mobily/ts-belt";
import { TABLE_FEATURES, type TTableFeatures } from "#/libs/table/features.ts";
import type { TListChange } from "#/libs/table/list-patch.ts";

export type TServerTableOptions<TData extends RowData, TSort extends string> = {
	readonly columns: TableOptions<TTableFeatures, TData>["columns"];
	readonly data: readonly TData[];
	readonly getRowId: (row: TData) => string;
	readonly total: number;
	readonly page: number;
	readonly pageSize: number;
	readonly sortBy: TSort;
	readonly sortDir: TSortDirection;
	readonly sortKeys: readonly TSort[];
	readonly onChange: TListChange<TSort>;
	readonly initialColumnVisibility?: ColumnVisibilityState;
};

type TServerState = Pick<TableState<TTableFeatures>, "sorting" | "pagination">;

const resolve = <TValue>(updater: Updater<TValue>, previous: TValue): TValue =>
	updater instanceof Function ? updater(previous) : updater;

const directionOf = (desc: boolean): TSortDirection =>
	desc ? SORT_DIRECTION.DESC : SORT_DIRECTION.ASC;

export const useServerTable = <TData extends RowData, TSort extends string>(
	options: TServerTableOptions<TData, TSort>,
): Table<TTableFeatures, TData> => {
	const sorting = (): SortingState => [
		{ id: options.sortBy, desc: options.sortDir === SORT_DIRECTION.DESC },
	];
	const pagination = (): PaginationState => ({
		pageIndex: options.page - 1,
		pageSize: options.pageSize,
	});

	return createTable<TTableFeatures, TData>({
		features: TABLE_FEATURES,
		columns: options.columns,
		get data(): readonly TData[] {
			return options.data;
		},
		getRowId: options.getRowId,
		manualSorting: true,
		manualPagination: true,
		enableMultiSort: false,
		enableSortingRemoval: false,
		get rowCount(): number {
			return options.total;
		},
		initialState: { columnVisibility: options.initialColumnVisibility ?? {} },
		get state(): TServerState {
			return { sorting: sorting(), pagination: pagination() };
		},
		onSortingChange: (updater): void => {
			const first = A.head(resolve(updater, sorting()));
			const sortBy = A.find(options.sortKeys, (key) => key === first?.id);
			O.match(
				sortBy,
				(key): void =>
					options.onChange({
						sortBy: key,
						sortDir: directionOf(first?.desc === true),
						page: 1,
					}),
				(): void => undefined,
			);
		},
		onPaginationChange: (updater): void => {
			const next = resolve(updater, pagination());
			options.onChange({ page: next.pageIndex + 1, pageSize: next.pageSize });
		},
	});
};
