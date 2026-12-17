import { cn } from "@app/components/lib/utils";
import { TableHead } from "@app/components/ui/table";
import { SORT_DIRECTION } from "@app/schemas";
import {
	type Column,
	flexRender,
	type Header,
	type RowData,
} from "@app/solid/table";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { match } from "ts-pattern";
import type { TTableFeatures } from "#/libs/table/features.ts";
import { DataTableSortButton } from "#/routes/_authenticated/_components/data-table-sort-button.tsx";

const ARIA_SORT = {
	ASCENDING: "ascending",
	DESCENDING: "descending",
	NONE: "none",
} as const;

type TAriaSort = (typeof ARIA_SORT)[keyof typeof ARIA_SORT];

const ariaSortFor = <TData extends RowData>(
	column: Column<TTableFeatures, TData, unknown>,
): TAriaSort | undefined =>
	match({ sortable: column.getCanSort(), sorted: column.getIsSorted() })
		.with({ sortable: false }, (): undefined => undefined)
		.with({ sorted: SORT_DIRECTION.ASC }, (): TAriaSort => ARIA_SORT.ASCENDING)
		.with(
			{ sorted: SORT_DIRECTION.DESC },
			(): TAriaSort => ARIA_SORT.DESCENDING,
		)
		.otherwise((): TAriaSort => ARIA_SORT.NONE);

type TDataTableHeaderProps<TData extends RowData> = {
	header: Header<TTableFeatures, TData, unknown>;
};

export const DataTableHeader = <TData extends RowData>(
	props: TDataTableHeaderProps<TData>,
): JSX.Element => {
	const label = (): JSX.Element =>
		flexRender(props.header.column.columnDef.header, props.header.getContext());

	return (
		<TableHead
			aria-sort={ariaSortFor(props.header.column)}
			class={cn(
				props.header.column.columnDef.meta?.class,
				props.header.column.columnDef.meta?.headerClass,
			)}
		>
			<Show when={!props.header.isPlaceholder}>
				<Show when={props.header.column.getCanSort()} fallback={label()}>
					<DataTableSortButton
						label={label()}
						sorted={props.header.column.getIsSorted()}
						onToggle={() => props.header.column.toggleSorting()}
					/>
				</Show>
			</Show>
		</TableHead>
	);
};
