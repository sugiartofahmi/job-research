import {
	Table,
	TableBody,
	TableCell,
	TableHeader,
	TableRow,
} from "@app/components/ui/table";
import type {
	Column,
	PaginationState,
	RowData,
	Table as TTable,
} from "@app/solid/table";
import { A } from "@mobily/ts-belt";
import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import { match } from "ts-pattern";
import type { TTableFeatures } from "#/libs/table/features.ts";
import {
	DataTableColumnsMenu,
	type TColumnToggle,
} from "#/routes/_authenticated/_components/data-table-columns-menu.tsx";
import { DataTableHeader } from "#/routes/_authenticated/_components/data-table-header.tsx";
import { DataTablePagination } from "#/routes/_authenticated/_components/data-table-pagination.tsx";
import { DataTableRow } from "#/routes/_authenticated/_components/data-table-row.tsx";
import { EmptyState } from "#/routes/_authenticated/_components/empty-state.tsx";

type TDataTableProps<TData extends RowData> = {
	table: TTable<TTableFeatures, TData>;
	emptyMessage: string;
	toolbar?: JSX.Element;
	paginated?: boolean;
	onRowClick?: (row: TData) => void;
};

const columnLabel = <TData extends RowData>(
	column: Column<TTableFeatures, TData, unknown>,
): string =>
	column.columnDef.meta?.label ??
	match(column.columnDef.header)
		.with(undefined, () => column.id)
		.otherwise((header) => (typeof header === "string" ? header : column.id));

const toToggle = <TData extends RowData>(
	column: Column<TTableFeatures, TData, unknown>,
): TColumnToggle => ({
	id: column.id,
	label: columnLabel(column),
	visible: column.getIsVisible(),
	toggle: () => column.toggleVisibility(),
});

export const DataTable = <TData extends RowData>(
	props: TDataTableProps<TData>,
): JSX.Element => {
	const toggles = (): readonly TColumnToggle[] =>
		A.map(
			A.filter(props.table.getAllLeafColumns(), (column) =>
				column.getCanHide(),
			),
			toToggle,
		);
	const pagination = (): PaginationState => props.table.atoms.pagination.get();

	return (
		<div class="flex flex-col gap-4">
			<div class="flex flex-wrap items-center gap-4">
				{props.toolbar}
				<DataTableColumnsMenu columns={toggles()} />
			</div>
			<Table>
				<TableHeader>
					<For
						each={props.table.getHeaderGroups()}
						keyed={(group): string => group.id}
					>
						{(group): JSX.Element => (
							<TableRow>
								<For
									each={group().headers}
									keyed={(header): string => header.id}
								>
									{(header): JSX.Element => (
										<DataTableHeader header={header()} />
									)}
								</For>
							</TableRow>
						)}
					</For>
				</TableHeader>
				<TableBody>
					<For
						each={props.table.getRowModel().rows}
						keyed={(row): string => row.id}
						fallback={
							<TableRow>
								<TableCell
									colspan={A.length(props.table.getVisibleLeafColumns())}
								>
									<EmptyState message={props.emptyMessage} />
								</TableCell>
							</TableRow>
						}
					>
						{(row, index): JSX.Element => (
							<DataTableRow
								row={row()}
								index={index()}
								onOpen={props.onRowClick}
							/>
						)}
					</For>
				</TableBody>
			</Table>
			<Show when={props.paginated}>
				<DataTablePagination
					pageIndex={pagination().pageIndex}
					pageSize={pagination().pageSize}
					pageCount={props.table.getPageCount()}
					rowCount={props.table.getRowCount()}
					canPrevious={props.table.getCanPreviousPage()}
					canNext={props.table.getCanNextPage()}
					onPageIndexChange={(index) => props.table.setPageIndex(index)}
					onPageSizeChange={(size) => props.table.setPageSize(size)}
				/>
			</Show>
		</div>
	);
};
